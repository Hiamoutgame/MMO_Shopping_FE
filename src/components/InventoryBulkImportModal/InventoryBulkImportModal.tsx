import { useEffect, useMemo, useState } from 'react';
import readXlsxFile, { type Row as XlsxRow } from 'read-excel-file/browser';
import { adminInventoryApi } from '../../common/apis/adminApi';
import { getAdminErrorMessage } from '../../common/libs/adminForm';
import { cn } from '../../common/libs/cn';
import { formatCurrency } from '../../common/libs/formatter';
import type {
  AdminProductDto,
  ImportColumnGroup,
  ImportFileType,
  InventoryBulkImportResponse,
  InventoryImportColumnMapping,
  InventoryImportPreset,
  InventoryImportPresetConfig,
  InventoryImportPreviewResponse,
} from '../../common/models/admin';
import { AdminField, AdminSelectField } from '../AdminForm/AdminForm';
import { AdminModal } from '../AdminModal/AdminModal';
import { Button } from '../Button/Button';

export interface InventoryBulkImportModalProps {
  open: boolean;
  onClose: () => void;
  products: AdminProductDto[];
  defaultProductId?: string;
  defaultPresetId?: string;
  onImported: (result: InventoryBulkImportResponse) => void;
}

const MAX_IMPORT_ROWS = 1000;
const PREVIEW_LIMIT = 5;
const COST_PRICE_REGEX = /^\d+(\.\d{1,4})?$/;
const PAYLOAD_KEY_REGEX = /^[A-Za-z0-9][A-Za-z0-9_\- ]{0,99}$/;
const PUBLIC_KEY_REGEX = /^[A-Za-z][A-Za-z0-9_]{0,49}$/;

const SENSITIVE_PUBLIC_KEYS = new Set([
  'password',
  'pass',
  'passwd',
  'pwd',
  'emailpassword',
  'mailpass',
  'cookie',
  'cookies',
  '2fa',
  'twofa',
  'twofactor',
  'totp',
  'otp',
  'secret',
  'token',
  'accesstoken',
  'refreshtoken',
  'apikey',
  'privatekey',
  'recoverycode',
  'session',
  'sessionid',
  'credentials',
  'payload',
  'encryptedpayload',
]);

const PAYLOAD_SUGGESTIONS = [
  'username',
  'password',
  'email',
  'emailPassword',
  '2fa',
  'cookie',
] as const;

const PUBLIC_SUGGESTIONS = [
  'followerCount',
  'videoCount',
  'niche',
  'engagementRate',
] as const;

type DelimiterOption = '|' | ':' | ';' | ',' | '\t' | 'custom';

interface ColumnMappingDraft {
  group: ImportColumnGroup;
  fieldKey: string;
}

interface ParsedRowEvaluation {
  rawIndex: number;
  displayRowNumber: number;
  cells: string[];
  errors: string[];
}

function normalizeFieldKey(key: string): string {
  return key
    .toLowerCase()
    .trim()
    .replace(/[\s_-]/g, '');
}

function isSensitiveFieldKey(key: string): boolean {
  return SENSITIVE_PUBLIC_KEYS.has(normalizeFieldKey(key));
}

function toCellString(cell: XlsxRow[number] | undefined): string {
  if (cell === null || cell === undefined) return '';
  if (cell instanceof Date) return cell.toISOString();
  return String(cell).trim();
}

function parseTxtRows(text: string, delimiter: string): string[][] {
  if (!text.trim() || !delimiter) return [];
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim() !== '')
    .map((line) => line.split(delimiter).map((cell) => cell.trim()));
}

function delimiterToOption(delimiter: string | null | undefined): {
  option: DelimiterOption;
  custom: string;
} {
  if (
    delimiter === '|' ||
    delimiter === ':' ||
    delimiter === ';' ||
    delimiter === ',' ||
    delimiter === '\t'
  ) {
    return { option: delimiter, custom: '' };
  }
  if (delimiter) {
    return { option: 'custom', custom: delimiter };
  }
  return { option: '|', custom: '' };
}

function defaultMappingForColumn(index: number): ColumnMappingDraft {
  if (index === 0) return { group: 'payload', fieldKey: 'username' };
  if (index === 1) return { group: 'payload', fieldKey: 'password' };
  if (index === 2) return { group: 'payload', fieldKey: 'email' };
  if (index === 3) return { group: 'payload', fieldKey: '2fa' };
  return { group: 'ignore', fieldKey: '' };
}

function validateMappingDrafts(
  drafts: ColumnMappingDraft[],
  expectedColumnCount: number,
  defaultCostPrice: string,
  defaultPrice: string,
  hasPriceColumn: boolean,
): string | null {
  if (expectedColumnCount < 1) {
    return 'Chưa có dữ liệu hoặc số cột chuẩn không hợp lệ.';
  }
  const activeDrafts = drafts.slice(0, expectedColumnCount);
  const payloadDrafts = activeDrafts.filter((d) => d.group === 'payload');
  if (payloadDrafts.length < 1) {
    return 'Phải gán ít nhất 1 cột vào nhóm Mã hóa (payload).';
  }
  if (activeDrafts.filter((d) => d.group === 'costPrice').length > 1) {
    return 'Chỉ được gán tối đa 1 cột Giá vốn (costPrice).';
  }
  if (activeDrafts.filter((d) => d.group === 'price').length > 1) {
    return 'Chỉ được gán tối đa 1 cột Giá bán (price).';
  }

  const payloadKeys = new Set<string>();
  for (let i = 0; i < activeDrafts.length; i += 1) {
    const d = activeDrafts[i];
    if (d.group !== 'payload') continue;
    const key = d.fieldKey.trim() || `column_${i}`;
    if (!PAYLOAD_KEY_REGEX.test(key)) {
      return `Tên trường bí mật ở Cột ${i + 1} ("${key}") chỉ được gồm chữ, số, _, -, dấu cách (tối đa 100 ký tự).`;
    }
    if (payloadKeys.has(key)) {
      return `Tên trường bí mật "${key}" bị trùng lặp.`;
    }
    payloadKeys.add(key);
  }

  const publicKeys = new Set<string>();
  for (let i = 0; i < activeDrafts.length; i += 1) {
    const d = activeDrafts[i];
    if (d.group !== 'publicMetadata') continue;
    const key = d.fieldKey.trim();
    if (!key) {
      return `Cột ${i + 1} thuộc nhóm Công khai phải có tên trường.`;
    }
    if (isSensitiveFieldKey(key)) {
      return `Không được phép đưa trường nhạy cảm "${key}" vào thông tin công khai (publicMetadata).`;
    }
    if (!PUBLIC_KEY_REGEX.test(key)) {
      return `Tên trường công khai ở Cột ${i + 1} ("${key}") phải bắt đầu bằng chữ cái và chỉ gồm chữ, số, _.`;
    }
    if (publicKeys.has(key)) {
      return `Tên trường công khai "${key}" bị trùng lặp.`;
    }
    publicKeys.add(key);
  }

  const trimmedCost = defaultCostPrice.trim();
  if (trimmedCost && !COST_PRICE_REGEX.test(trimmedCost)) {
    return 'Giá vốn chung phải là số thập phân không âm hợp lệ (VD: 25000 hoặc 25000.0000).';
  }

  const trimmedPrice = defaultPrice.trim();
  if (!hasPriceColumn && !trimmedPrice) {
    return 'Vui lòng map 1 cột Giá bán hoặc nhập Giá bán mặc định cho cả lô.';
  }
  if (trimmedPrice && !COST_PRICE_REGEX.test(trimmedPrice)) {
    return 'Giá bán mặc định phải là số thập phân không âm hợp lệ (VD: 120000).';
  }

  return null;
}

function toColumnMappings(
  drafts: ColumnMappingDraft[],
  expectedColumnCount: number,
): InventoryImportColumnMapping[] {
  return drafts.slice(0, expectedColumnCount).map((draft, columnIndex) => ({
    columnIndex,
    group: draft.group,
    ...(draft.group === 'payload' || draft.group === 'publicMetadata'
      ? { fieldKey: draft.fieldKey.trim() || (draft.group === 'payload' ? `column_${columnIndex}` : '') }
      : {}),
  }));
}

function InventoryBulkImportBody({
  onClose,
  products,
  defaultProductId,
  defaultPresetId,
  onImported,
}: Omit<InventoryBulkImportModalProps, 'open'>) {
  const tiktokProducts = useMemo(
    () => products.filter((p) => !p.slug.startsWith('buff-')),
    [products],
  );

  const initialProduct =
    tiktokProducts.find((p) => p.id === defaultProductId) ?? tiktokProducts[0] ?? null;

  const [productId, setProductId] = useState(initialProduct?.id ?? '');

  // Presets
  const [presets, setPresets] = useState<InventoryImportPreset[]>([]);
  const [presetsLoading, setPresetsLoading] = useState(true);
  const [selectedPresetId, setSelectedPresetId] = useState(defaultPresetId ?? '');
  const [savePresetOpen, setSavePresetOpen] = useState(false);
  const [presetName, setPresetName] = useState('');
  const [presetSourceName, setPresetSourceName] = useState('');
  const [presetBusy, setPresetBusy] = useState(false);
  const [presetNotice, setPresetNotice] = useState<string | null>(null);
  const [presetDeleteConfirm, setPresetDeleteConfirm] = useState(false);

  // File & Parsing
  const [fileName, setFileName] = useState('');
  const [fileType, setFileType] = useState<ImportFileType>('TXT');
  const [rawTxt, setRawTxt] = useState('');
  const [delimiterOption, setDelimiterOption] = useState<DelimiterOption>('|');
  const [customDelimiter, setCustomDelimiter] = useState('');
  const [hasHeader, setHasHeader] = useState(false);
  const [xlsxSheets, setXlsxSheets] = useState<Array<{ name: string; rows: string[][] }>>([]);
  const [selectedSheet, setSelectedSheet] = useState('');
  const [fileReading, setFileReading] = useState(false);

  // Row edits & ignores
  const [rowEdits, setRowEdits] = useState<Record<number, string[]>>({});
  const [rowRawDrafts, setRowRawDrafts] = useState<Record<number, string>>({});
  const [ignoredRows, setIgnoredRows] = useState<Record<number, boolean>>({});

  // Mapping & Cost
  const [columnDrafts, setColumnDrafts] = useState<ColumnMappingDraft[]>(() =>
    Array.from({ length: 8 }, (_, idx) => defaultMappingForColumn(idx)),
  );
  const [defaultCostPrice, setDefaultCostPrice] = useState('');
  const [defaultPrice, setDefaultPrice] = useState('');

  // Server Preview & Import
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const [previewLoading, setPreviewLoading] = useState(false);
  const [serverPreview, setServerPreview] = useState<InventoryImportPreviewResponse | null>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<InventoryBulkImportResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeDelimiter =
    fileType === 'TXT'
      ? delimiterOption === 'custom'
        ? customDelimiter
        : delimiterOption
      : '|';

  const applyPresetToState = (preset: InventoryImportPreset) => {
    setFileType(preset.fileType);
    const parsedDelim = delimiterToOption(preset.config.delimiter);
    setDelimiterOption(parsedDelim.option);
    setCustomDelimiter(parsedDelim.custom);
    setHasHeader(Boolean(preset.config.hasHeader));
    if (preset.config.sheetName) {
      setSelectedSheet(preset.config.sheetName);
    }
    setDefaultCostPrice(preset.config.defaultCostPrice ?? '');

    const maxMappedIdx = preset.config.columnMappings.reduce(
      (max, m) => Math.max(max, m.columnIndex),
      0,
    );
    const nextDrafts = Array.from({ length: Math.max(maxMappedIdx + 1, 8) }, (_, idx) => {
      const found = preset.config.columnMappings.find((m) => m.columnIndex === idx);
      return found
        ? { group: found.group, fieldKey: found.fieldKey ?? '' }
        : { group: 'ignore' as ImportColumnGroup, fieldKey: '' };
    });
    setColumnDrafts(nextDrafts);
    setServerPreview(null);
  };

  useEffect(() => {
    let cancelled = false;
    adminInventoryApi
      .importPresets({ page: 1, pageSize: 100 })
      .then((res) => {
        if (cancelled) return;
        setPresets(res.items);
        if (defaultPresetId) {
          const found = res.items.find((p) => p.id === defaultPresetId);
          if (found) applyPresetToState(found);
        }
      })
      .catch(() => {
        if (!cancelled) setPresets([]);
      })
      .finally(() => {
        if (!cancelled) setPresetsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [defaultPresetId]);

  const sourceRows = useMemo(() => {
    if (fileType === 'TXT') {
      return parseTxtRows(rawTxt, activeDelimiter);
    }
    const sheetObj = xlsxSheets.find((s) => s.name === selectedSheet) ?? xlsxSheets[0];
    return sheetObj?.rows ?? [];
  }, [activeDelimiter, fileType, rawTxt, selectedSheet, xlsxSheets]);

  const headerCells = useMemo(
    () => (hasHeader && sourceRows.length > 0 ? sourceRows[0] : []),
    [hasHeader, sourceRows],
  );
  const rawDataRows = useMemo(
    () => (hasHeader ? sourceRows.slice(1) : sourceRows),
    [hasHeader, sourceRows],
  );

  const expectedColumnCount = useMemo(() => {
    if (hasHeader && headerCells.length > 0) return headerCells.length;
    if (rawDataRows.length > 0) return (rowEdits[0] ?? rawDataRows[0]).length;
    return 0;
  }, [hasHeader, headerCells, rawDataRows, rowEdits]);

  const normalizedDrafts = useMemo(() => {
    if (columnDrafts.length >= expectedColumnCount) return columnDrafts;
    return [
      ...columnDrafts,
      ...Array.from({ length: expectedColumnCount - columnDrafts.length }, (_, offset) =>
        defaultMappingForColumn(columnDrafts.length + offset),
      ),
    ];
  }, [columnDrafts, expectedColumnCount]);

  const hasCostColumn = useMemo(
    () => normalizedDrafts.slice(0, expectedColumnCount).some((d) => d.group === 'costPrice'),
    [expectedColumnCount, normalizedDrafts],
  );
  const hasPriceColumn = useMemo(
    () => normalizedDrafts.slice(0, expectedColumnCount).some((d) => d.group === 'price'),
    [expectedColumnCount, normalizedDrafts],
  );

  const mappingError = useMemo(() => {
    if (rawDataRows.length === 0) return null;
    return validateMappingDrafts(
      normalizedDrafts,
      expectedColumnCount,
      hasCostColumn ? '' : defaultCostPrice,
      defaultPrice,
      hasPriceColumn,
    );
  }, [defaultCostPrice, defaultPrice, expectedColumnCount, hasCostColumn, hasPriceColumn, normalizedDrafts, rawDataRows.length]);

  const evaluations = useMemo<ParsedRowEvaluation[]>(() => {
    const activeMappings = normalizedDrafts.slice(0, expectedColumnCount);
    return rawDataRows
      .map((row, rawIndex) => {
        if (ignoredRows[rawIndex]) return null;
        const cells = rowEdits[rawIndex] ?? row;
        const errors: string[] = [];

        if (expectedColumnCount > 0 && cells.length !== expectedColumnCount) {
          errors.push(`Lệch số cột: có ${cells.length} cột, cần ${expectedColumnCount} cột.`);
        } else if (expectedColumnCount > 0) {
          let hasPayloadValue = false;
          activeMappings.forEach((mapping, colIdx) => {
            const val = (cells[colIdx] ?? '').trim();
            if (mapping.group === 'payload' && val !== '') {
              hasPayloadValue = true;
            } else if (mapping.group === 'costPrice' && val !== '' && !COST_PRICE_REGEX.test(val)) {
              errors.push(`Cột ${colIdx + 1} (Giá vốn): giá trị không hợp lệ.`);
            } else if (mapping.group === 'price') {
              if (val === '' && !defaultPrice.trim()) {
                errors.push(`Cột ${colIdx + 1} (Giá bán): thiếu giá và không có giá mặc định.`);
              } else if (val !== '' && !COST_PRICE_REGEX.test(val)) {
                errors.push(`Cột ${colIdx + 1} (Giá bán): giá trị không hợp lệ.`);
              }
            } else if (mapping.group === 'publicMetadata' && val !== '') {
              const key = mapping.fieldKey.trim();
              if ((key === 'followerCount' || key === 'videoCount') && !/^\d{1,10}$/.test(val)) {
                errors.push(`Cột ${colIdx + 1} (${key}): phải là số nguyên >= 0.`);
              }
            }
          });
          if (activeMappings.some((m) => m.group === 'payload') && !hasPayloadValue) {
            errors.push('Thiếu toàn bộ giá trị tài khoản bí mật (payload).');
          }
        }

        return {
          rawIndex,
          displayRowNumber: hasHeader ? rawIndex + 2 : rawIndex + 1,
          cells,
          errors,
        };
      })
      .filter((item): item is ParsedRowEvaluation => item !== null);
  }, [defaultPrice, expectedColumnCount, hasHeader, ignoredRows, normalizedDrafts, rawDataRows, rowEdits]);

  const invalidRows = useMemo(
    () => evaluations.filter((row) => row.errors.length > 0),
    [evaluations],
  );
  const validRowsCount = evaluations.length - invalidRows.length;
  const ignoredCount = useMemo(
    () => Object.values(ignoredRows).filter(Boolean).length,
    [ignoredRows],
  );

  const resetParsedEdits = () => {
    setRowEdits({});
    setRowRawDrafts({});
    setIgnoredRows({});
    setServerPreview(null);
    setImportResult(null);
    setError(null);
    setIdempotencyKey(crypto.randomUUID());
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    resetParsedEdits();
    setFileName(file.name);
    setError(null);

    const lower = file.name.toLowerCase();
    if (lower.endsWith('.xlsx')) {
      setFileType('XLSX');
      setFileReading(true);
      try {
        const sheets = await readXlsxFile(file);
        const mapped = sheets.map((sheet) => ({
          name: sheet.sheet,
          rows: sheet.data
            .map((row) => row.map((cell) => toCellString(cell)))
            .filter((row) => row.some((cell) => cell !== '')),
        }));
        setXlsxSheets(mapped);
        setSelectedSheet(mapped[0]?.name ?? '');
        setRawTxt('');
      } catch (err) {
        setError(getAdminErrorMessage(err, 'Không thể đọc file .xlsx. Hãy kiểm tra định dạng tệp.'));
        setXlsxSheets([]);
      } finally {
        setFileReading(false);
      }
    } else {
      setFileType('TXT');
      setXlsxSheets([]);
      setSelectedSheet('');
      try {
        const text = await file.text();
        setRawTxt(text);
      } catch (err) {
        setError(getAdminErrorMessage(err, 'Không thể đọc nội dung tệp văn bản.'));
      }
    }
  };

  const handleSelectPreset = (nextPresetId: string) => {
    setSelectedPresetId(nextPresetId);
    setPresetNotice(null);
    setPresetDeleteConfirm(false);
    if (!nextPresetId) return;
    const found = presets.find((p) => p.id === nextPresetId);
    if (found) {
      applyPresetToState(found);
      setPresetNotice(`Đã áp dụng preset "${found.name}".`);
    }
  };

  const buildCurrentPresetConfig = (): InventoryImportPresetConfig | null => {
    if (expectedColumnCount < 1) {
      setError('Cần tải dữ liệu mẫu để xác định số cột trước khi lưu Preset.');
      return null;
    }
    const err = validateMappingDrafts(
      normalizedDrafts,
      expectedColumnCount,
      hasCostColumn ? '' : defaultCostPrice,
      defaultPrice,
      hasPriceColumn,
    );
    if (err) {
      setError(err);
      return null;
    }
    return {
      delimiter: fileType === 'TXT' ? activeDelimiter || '|' : null,
      hasHeader,
      sheetName: fileType === 'XLSX' ? selectedSheet || null : null,
      defaultCostPrice:
        !hasCostColumn && defaultCostPrice.trim() ? defaultCostPrice.trim() : null,
      columnMappings: toColumnMappings(normalizedDrafts, expectedColumnCount),
    };
  };

  const handleSaveNewPreset = async () => {
    setError(null);
    setPresetNotice(null);
    const name = presetName.trim();
    if (name.length < 2) {
      setError('Tên Preset phải có ít nhất 2 ký tự.');
      return;
    }
    const config = buildCurrentPresetConfig();
    if (!config) return;

    setPresetBusy(true);
    try {
      const res = await adminInventoryApi.createImportPreset({
        name,
        ...(presetSourceName.trim() ? { sourceName: presetSourceName.trim() } : {}),
        fileType,
        config,
      });
      setPresets((prev) => [res.preset, ...prev]);
      setSelectedPresetId(res.preset.id);
      setSavePresetOpen(false);
      setPresetName('');
      setPresetSourceName('');
      setPresetNotice(`Đã lưu preset "${res.preset.name}".`);
    } catch (err) {
      setError(getAdminErrorMessage(err, 'Không thể lưu preset.'));
    } finally {
      setPresetBusy(false);
    }
  };

  const handleUpdatePreset = async () => {
    if (!selectedPresetId) return;
    setError(null);
    setPresetNotice(null);
    const config = buildCurrentPresetConfig();
    if (!config) return;

    setPresetBusy(true);
    try {
      const res = await adminInventoryApi.updateImportPreset(selectedPresetId, {
        fileType,
        config,
      });
      setPresets((prev) => prev.map((p) => (p.id === res.preset.id ? res.preset : p)));
      setPresetNotice(`Đã cập nhật preset "${res.preset.name}".`);
    } catch (err) {
      setError(getAdminErrorMessage(err, 'Không thể cập nhật preset.'));
    } finally {
      setPresetBusy(false);
    }
  };

  const handleDeletePreset = async () => {
    if (!selectedPresetId) return;
    setPresetBusy(true);
    setError(null);
    setPresetNotice(null);
    try {
      await adminInventoryApi.deleteImportPreset(selectedPresetId);
      setPresets((prev) => prev.filter((p) => p.id !== selectedPresetId));
      setSelectedPresetId('');
      setPresetDeleteConfirm(false);
      setPresetNotice('Đã xóa preset.');
    } catch (err) {
      setError(getAdminErrorMessage(err, 'Không thể xóa preset.'));
    } finally {
      setPresetBusy(false);
    }
  };

  const updateColumnDraft = (colIdx: number, patch: Partial<ColumnMappingDraft>) => {
    setServerPreview(null);
    setColumnDrafts((prev) => {
      const base =
        prev.length > colIdx
          ? [...prev]
          : [
              ...prev,
              ...Array.from({ length: colIdx + 1 - prev.length }, (_, offset) =>
                defaultMappingForColumn(prev.length + offset),
              ),
            ];
      const nextItem = { ...base[colIdx], ...patch };
      if (patch.group === 'payload' && !nextItem.fieldKey) {
        nextItem.fieldKey = PAYLOAD_SUGGESTIONS[colIdx] ?? `field_${colIdx + 1}`;
      } else if (patch.group === 'publicMetadata' && !nextItem.fieldKey) {
        nextItem.fieldKey = 'niche';
      } else if (patch.group === 'costPrice' || patch.group === 'price' || patch.group === 'ignore') {
        nextItem.fieldKey = '';
      }
      base[colIdx] = nextItem;
      return base;
    });
  };

  const applyEditedRow = (rawIndex: number) => {
    const rawStr = rowRawDrafts[rawIndex];
    if (rawStr === undefined) return;
    const joinSep = activeDelimiter || '|';
    const nextCells = rawStr.split(joinSep).map((cell) => cell.trim());
    setRowEdits((prev) => ({ ...prev, [rawIndex]: nextCells }));
    setServerPreview(null);
  };

  const ignoreRow = (rawIndex: number) => {
    setIgnoredRows((prev) => ({ ...prev, [rawIndex]: true }));
    setServerPreview(null);
  };

  const buildRowsPayload = () => evaluations.map((row) => row.cells);

  const canRunPreview =
    Boolean(productId) &&
    evaluations.length > 0 &&
    evaluations.length <= MAX_IMPORT_ROWS &&
    !mappingError &&
    !previewLoading &&
    !importing;

  const canImport =
    canRunPreview &&
    invalidRows.length === 0;

  const runServerPreview = async () => {
    if (!canRunPreview) return;
    setPreviewLoading(true);
    setError(null);
    try {
      const res = await adminInventoryApi.previewImport({
        productId,
        rows: buildRowsPayload(),
        expectedColumnCount,
        columnMappings: toColumnMappings(normalizedDrafts, expectedColumnCount),
        defaultCostPrice:
          !hasCostColumn && defaultCostPrice.trim() ? defaultCostPrice.trim() : null,
        defaultPrice: defaultPrice.trim() ? defaultPrice.trim() : null,
      });
      setServerPreview(res);
    } catch (err) {
      setError(getAdminErrorMessage(err, 'Không thể kiểm tra dữ liệu trên máy chủ.'));
    } finally {
      setPreviewLoading(false);
    }
  };

  const runBulkImport = async () => {
    if (!canImport) return;
    setImporting(true);
    setError(null);
    try {
      const res = await adminInventoryApi.bulkImport(
        {
          productId,
          rows: buildRowsPayload(),
          expectedColumnCount,
          columnMappings: toColumnMappings(normalizedDrafts, expectedColumnCount),
          defaultCostPrice:
            !hasCostColumn && defaultCostPrice.trim() ? defaultCostPrice.trim() : null,
          defaultPrice: defaultPrice.trim() ? defaultPrice.trim() : null,
          ...(selectedPresetId ? { presetId: selectedPresetId } : {}),
        },
        idempotencyKey,
      );
      setImportResult(res);
      setIdempotencyKey(crypto.randomUUID());
      onImported(res);
    } catch (err) {
      setError(getAdminErrorMessage(err, 'Không thể nhập kho hàng loạt.'));
    } finally {
      setImporting(false);
    }
  };

  return (
    <AdminModal
      open
      title="Nhập hàng loạt tài khoản TikTok (.txt / .xlsx)"
      description="Phân tách dữ liệu bí mật (mã hóa) và thông tin công khai, kiểm tra lệch cột và lưu Preset nguồn hàng."
      onClose={() => {
        if (!importing && !previewLoading) onClose();
      }}
      footer={
        importResult ? (
          <Button size="sm" onClick={onClose}>
            Đóng
          </Button>
        ) : (
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={onClose}
              disabled={importing || previewLoading}
            >
              Hủy
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={!canRunPreview}
              onClick={() => void runServerPreview()}
            >
              {previewLoading ? 'Đang kiểm tra...' : 'Kiểm tra trên máy chủ (Preview)'}
            </Button>
            <Button
              size="sm"
              disabled={!canImport}
              onClick={() => void runBulkImport()}
            >
              {importing
                ? 'Đang nhập kho...'
                : `Xác nhận & Nhập kho (${evaluations.length} dòng)`}
            </Button>
          </>
        )
      }
    >
      {importResult ? (
        <div className="flex flex-col gap-3 rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-5 text-[13px] text-emerald-100">
          <p className="text-base font-extrabold text-emerald-300">
            Đã nhập thành công {importResult.importedCount} tài khoản TikTok vào kho!
          </p>
          <p className="text-xs text-[#DCE4F8]">
            Dữ liệu tài khoản đã được mã hóa an toàn. Hãy mở từng tài khoản ở danh sách kho để tải ảnh xem trước (previewImages) trước khi mở bán trên sàn.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-5 text-[13px]">
          {error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-200"
            >
              {error}
            </p>
          )}

          {/* 1. Chọn Kho TikTok */}
          <section className="grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-[#07080D] p-4 md:grid-cols-2">
            <AdminSelectField
              label="Kho TikTok"
              value={productId}
              disabled={importing}
              onChange={(e) => {
                setProductId(e.target.value);
                setServerPreview(null);
              }}
              options={
                tiktokProducts.length
                  ? tiktokProducts.map((p) => ({ label: p.name, value: p.id }))
                  : [{ label: 'Chưa có Kho TikTok nào', value: '' }]
              }
            />
            <AdminField
              label={hasPriceColumn ? 'Giá bán mặc định (khi ô giá trống)' : 'Giá bán mặc định cho cả lô (VND)'}
              placeholder="VD: 120000"
              inputMode="decimal"
              value={defaultPrice}
              disabled={importing}
              onChange={(e) => {
                setDefaultPrice(e.target.value);
                setServerPreview(null);
              }}
            />
          </section>

          {/* 2. Preset nguồn hàng */}
          <section className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#07080D] p-4">
            <div className="flex flex-wrap items-end gap-2">
              <AdminSelectField
                className="min-w-60 flex-1"
                label="Preset nguồn hàng đã lưu"
                value={selectedPresetId}
                disabled={presetsLoading || presetBusy || importing}
                onChange={(e) => handleSelectPreset(e.target.value)}
                options={[
                  {
                    label: presetsLoading ? 'Đang tải preset...' : '-- Chọn preset để áp dụng --',
                    value: '',
                  },
                  ...presets.map((p) => ({
                    label: `${p.name}${p.sourceName ? ` (${p.sourceName})` : ''} [${p.fileType}]`,
                    value: p.id,
                  })),
                ]}
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={presetBusy || importing}
                onClick={() => {
                  setSavePresetOpen((prev) => !prev);
                  setPresetDeleteConfirm(false);
                }}
                className="h-9"
              >
                {savePresetOpen ? 'Đóng lưu Preset' : 'Lưu thành Preset mới'}
              </Button>
              {selectedPresetId && (
                <>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={presetBusy || importing}
                    onClick={() => void handleUpdatePreset()}
                    className="h-9"
                  >
                    Cập nhật Preset
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={presetBusy || importing}
                    onClick={() => setPresetDeleteConfirm(true)}
                    className="h-9 text-[#FF5C5C]"
                  >
                    Xóa Preset
                  </Button>
                </>
              )}
            </div>

            {presetNotice && (
              <p className="text-xs font-semibold text-emerald-300">{presetNotice}</p>
            )}

            {presetDeleteConfirm && selectedPresetId && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs">
                <span className="text-rose-100">
                  Xác nhận xóa preset đang chọn? Thao tác này không ảnh hưởng các tài khoản đã nhập.
                </span>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={presetBusy}
                    onClick={() => setPresetDeleteConfirm(false)}
                  >
                    Hủy
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={presetBusy}
                    onClick={() => void handleDeletePreset()}
                  >
                    {presetBusy ? 'Đang xóa...' : 'Xác nhận xóa'}
                  </Button>
                </div>
              </div>
            )}

            {savePresetOpen && (
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-sky-400/25 bg-[#0B1020] p-3 md:grid-cols-3">
                <AdminField
                  label="Tên Preset (2-120 ký tự)"
                  placeholder="VD: Nguồn TikTok Via 1"
                  value={presetName}
                  disabled={presetBusy}
                  onChange={(e) => setPresetName(e.target.value)}
                />
                <AdminField
                  label="Nhãn nguồn hàng (tùy chọn)"
                  placeholder="VD: NCC Minh"
                  value={presetSourceName}
                  disabled={presetBusy}
                  onChange={(e) => setPresetSourceName(e.target.value)}
                />
                <div className="flex items-end">
                  <Button
                    type="button"
                    size="sm"
                    disabled={presetBusy}
                    onClick={() => void handleSaveNewPreset()}
                    className="h-9 w-full"
                  >
                    {presetBusy ? 'Đang lưu...' : 'Lưu Preset'}
                  </Button>
                </div>
              </div>
            )}
          </section>

          {/* 3. Chọn tệp .txt / .xlsx và tùy chọn đọc */}
          <section className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#07080D] p-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <label className="md:col-span-2">
                <span className="font-mono text-[10px] font-extrabold uppercase tracking-[1.3px] text-[#566079]">
                  Tệp nguồn (.txt hoặc .xlsx, tối đa 1.000 dòng)
                </span>
                <input
                  type="file"
                  accept=".txt,.xlsx"
                  disabled={fileReading || importing}
                  onChange={(e) => void handleFileChange(e)}
                  className="mt-1 block w-full cursor-pointer rounded-[10px] border border-white/10 bg-[#0B1020] px-3 py-1.5 text-xs text-[#DCE4F8] file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-[#0EA5FF]/20 file:px-3 file:py-1 file:text-xs file:font-bold file:text-sky-300"
                />
                {fileName && (
                  <p className="mt-1 text-[11px] text-[#94A3B8]">
                    Đã chọn: <strong className="text-white">{fileName}</strong> ({fileType})
                  </p>
                )}
              </label>

              <label className="flex cursor-pointer items-center gap-2 pt-5 text-xs text-[#DCE4F8]">
                <input
                  type="checkbox"
                  checked={hasHeader}
                  disabled={importing}
                  onChange={(e) => {
                    setHasHeader(e.target.checked);
                    resetParsedEdits();
                  }}
                />
                Dòng đầu là tiêu đề / ghi chú
              </label>
            </div>

            {fileType === 'TXT' ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <AdminSelectField
                  label="Ký tự phân tách cột (TXT)"
                  value={delimiterOption}
                  disabled={importing}
                  onChange={(e) => {
                    setDelimiterOption(e.target.value as DelimiterOption);
                    resetParsedEdits();
                  }}
                  options={[
                    { label: 'Dấu gạch dọc (|)', value: '|' },
                    { label: 'Dấu hai chấm (:)', value: ':' },
                    { label: 'Dấu chấm phẩy (;)', value: ';' },
                    { label: 'Dấu phẩy (,)', value: ',' },
                    { label: 'Tab (\\t)', value: '\t' },
                    { label: 'Tự nhập ký tự khác', value: 'custom' },
                  ]}
                />
                {delimiterOption === 'custom' && (
                  <AdminField
                    label="Ký tự phân tách tùy chỉnh"
                    placeholder="VD: || hoặc ---"
                    maxLength={10}
                    value={customDelimiter}
                    disabled={importing}
                    onChange={(e) => {
                      setCustomDelimiter(e.target.value);
                      resetParsedEdits();
                    }}
                  />
                )}
              </div>
            ) : (
              xlsxSheets.length > 1 && (
                <AdminSelectField
                  label="Chọn Sheet Excel"
                  value={selectedSheet}
                  disabled={importing}
                  onChange={(e) => {
                    setSelectedSheet(e.target.value);
                    resetParsedEdits();
                  }}
                  options={xlsxSheets.map((s) => ({
                    label: `${s.name} (${s.rows.length} dòng)`,
                    value: s.name,
                  }))}
                />
              )
            )}
          </section>

          {/* 4. Xem trước 5 dòng & Map cột */}
          {rawDataRows.length > 0 && (
            <section className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#07080D] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Map cột &amp; Xem trước {Math.min(PREVIEW_LIMIT, evaluations.length)} dòng đầu
                  </h3>
                  <p className="text-xs text-[#94A3B8]">
                    Số cột chuẩn: <strong className="font-mono text-white">{expectedColumnCount}</strong> · Phân tách cứng trường bí mật (<span className="text-sky-300">payload</span>) và thông tin công khai (<span className="text-emerald-300">publicMetadata</span>).
                  </p>
                </div>
                {!hasCostColumn && (
                  <AdminField
                    className="w-60"
                    label="Giá vốn chung cho cả lô (VND)"
                    placeholder="VD: 25000"
                    value={defaultCostPrice}
                    disabled={importing}
                    onChange={(e) => {
                      setDefaultCostPrice(e.target.value);
                      setServerPreview(null);
                    }}
                  />
                )}
              </div>

              {mappingError && (
                <p
                  role="alert"
                  className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-200"
                >
                  {mappingError}
                </p>
              )}

              <div className="overflow-x-auto rounded-xl border border-white/10">
                <table className="w-full min-w-[720px] text-left text-xs">
                  <thead className="border-b border-white/10 bg-[#0B1020]">
                    <tr>
                      <th className="px-3 py-2.5 font-mono text-[10px] uppercase text-[#566079]">
                        Dòng
                      </th>
                      {Array.from({ length: expectedColumnCount }, (_, colIdx) => {
                        const draft = normalizedDrafts[colIdx];
                        const isPayloadSuggestion = PAYLOAD_SUGGESTIONS.includes(
                          draft.fieldKey as (typeof PAYLOAD_SUGGESTIONS)[number],
                        );
                        const isPublicSuggestion = PUBLIC_SUGGESTIONS.includes(
                          draft.fieldKey as (typeof PUBLIC_SUGGESTIONS)[number],
                        );
                        const sensitiveViolation =
                          draft.group === 'publicMetadata' &&
                          draft.fieldKey.trim() !== '' &&
                          isSensitiveFieldKey(draft.fieldKey);

                        return (
                          <th key={colIdx} className="min-w-44 px-3 py-2.5 align-top">
                            <div className="mb-1.5 flex items-center justify-between gap-1 text-[11px] font-bold text-white">
                              <span>Cột {colIdx + 1}</span>
                              {headerCells[colIdx] && (
                                <span className="max-w-24 truncate font-mono text-[10px] text-[#7F8BA5]" title={headerCells[colIdx]}>
                                  ({headerCells[colIdx]})
                                </span>
                              )}
                            </div>

                            <select
                              aria-label={`Nhóm dữ liệu Cột ${colIdx + 1}`}
                              value={draft.group}
                              disabled={importing}
                              onChange={(e) =>
                                updateColumnDraft(colIdx, {
                                  group: e.target.value as ImportColumnGroup,
                                })
                              }
                              className="h-8 w-full rounded-lg border border-white/15 bg-[#07080D] px-2 text-[11px] font-semibold text-[#F8FAFC] outline-none focus:border-[#0EA5FF]"
                            >
                              <option value="payload">Mã hóa — bí mật (payload)</option>
                              <option value="publicMetadata">Công khai (publicMetadata)</option>
                              <option value="price">Giá bán từng dòng (price)</option>
                              <option value="costPrice">Giá vốn từng dòng</option>
                              <option value="ignore">Bỏ qua cột này</option>
                            </select>

                            {draft.group === 'payload' && (
                              <div className="mt-1.5 flex flex-col gap-1">
                                <select
                                  aria-label={`Trường payload Cột ${colIdx + 1}`}
                                  value={isPayloadSuggestion ? draft.fieldKey : '__custom__'}
                                  disabled={importing}
                                  onChange={(e) =>
                                    updateColumnDraft(colIdx, {
                                      fieldKey:
                                        e.target.value === '__custom__' ? 'extra' : e.target.value,
                                    })
                                  }
                                  className="h-7 w-full rounded-lg border border-sky-400/30 bg-[#07080D] px-2 text-[11px] text-sky-200 outline-none"
                                >
                                  {PAYLOAD_SUGGESTIONS.map((s) => (
                                    <option key={s} value={s}>
                                      {s}
                                    </option>
                                  ))}
                                  <option value="__custom__">Tự nhập tên trường...</option>
                                </select>
                                {!isPayloadSuggestion && (
                                  <input
                                    type="text"
                                    value={draft.fieldKey}
                                    placeholder="Tên trường bí mật"
                                    disabled={importing}
                                    onChange={(e) =>
                                      updateColumnDraft(colIdx, { fieldKey: e.target.value })
                                    }
                                    className="h-7 w-full rounded-lg border border-white/15 bg-[#07080D] px-2 font-mono text-[11px] text-white outline-none focus:border-[#0EA5FF]"
                                  />
                                )}
                              </div>
                            )}

                            {draft.group === 'publicMetadata' && (
                              <div className="mt-1.5 flex flex-col gap-1">
                                <select
                                  aria-label={`Trường công khai Cột ${colIdx + 1}`}
                                  value={isPublicSuggestion ? draft.fieldKey : '__custom__'}
                                  disabled={importing}
                                  onChange={(e) =>
                                    updateColumnDraft(colIdx, {
                                      fieldKey:
                                        e.target.value === '__custom__' ? 'region' : e.target.value,
                                    })
                                  }
                                  className="h-7 w-full rounded-lg border border-emerald-400/30 bg-[#07080D] px-2 text-[11px] text-emerald-200 outline-none"
                                >
                                  {PUBLIC_SUGGESTIONS.map((s) => (
                                    <option key={s} value={s}>
                                      {s}
                                    </option>
                                  ))}
                                  <option value="__custom__">Tự nhập tên trường...</option>
                                </select>
                                {!isPublicSuggestion && (
                                  <input
                                    type="text"
                                    value={draft.fieldKey}
                                    placeholder="Tên trường công khai"
                                    disabled={importing}
                                    onChange={(e) =>
                                      updateColumnDraft(colIdx, { fieldKey: e.target.value })
                                    }
                                    className={cn(
                                      'h-7 w-full rounded-lg border bg-[#07080D] px-2 font-mono text-[11px] text-white outline-none',
                                      sensitiveViolation
                                        ? 'border-rose-500 text-rose-300'
                                        : 'border-white/15 focus:border-[#0EA5FF]',
                                    )}
                                  />
                                )}
                                {sensitiveViolation && (
                                  <span className="text-[10px] font-semibold text-rose-400">
                                    Cấm dùng khóa nhạy cảm!
                                  </span>
                                )}
                              </div>
                            )}
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {evaluations.slice(0, PREVIEW_LIMIT).map((row) => (
                      <tr
                        key={row.rawIndex}
                        className={cn(row.errors.length > 0 && 'bg-rose-500/10')}
                      >
                        <td className="px-3 py-2 font-mono text-[11px] text-[#7F8BA5]">
                          #{row.displayRowNumber}
                        </td>
                        {Array.from({ length: expectedColumnCount }, (_, colIdx) => (
                          <td
                            key={colIdx}
                            className="max-w-44 truncate px-3 py-2 font-mono text-[11px] text-[#DCE4F8]"
                            title={row.cells[colIdx] ?? ''}
                          >
                            {row.cells[colIdx] ?? <span className="text-rose-400">(thiếu)</span>}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* 5. Tổng kết & Danh sách dòng lỗi lệch cột */}
          {rawDataRows.length > 0 && (
            <section className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#07080D] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap gap-4">
                  <span>
                    Tổng dòng đưa vào: <strong className="font-mono text-white">{evaluations.length}</strong>
                  </span>
                  <span>
                    Hợp lệ: <strong className="font-mono text-emerald-300">{validRowsCount}</strong>
                  </span>
                  <span>
                    Dòng lỗi / lệch cột:{' '}
                    <strong
                      className={cn(
                        'font-mono',
                        invalidRows.length > 0 ? 'text-rose-400' : 'text-[#94A3B8]',
                      )}
                    >
                      {invalidRows.length}
                    </strong>
                  </span>
                  {ignoredCount > 0 && (
                    <span className="text-[#94A3B8]">
                      Đã bỏ qua: <strong className="font-mono">{ignoredCount}</strong>
                    </span>
                  )}
                </div>
                {ignoredCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setIgnoredRows({});
                      setServerPreview(null);
                    }}
                    className="cursor-pointer font-bold text-[#0EA5FF] hover:underline"
                  >
                    Khôi phục dòng đã bỏ qua
                  </button>
                )}
              </div>

              {evaluations.length > MAX_IMPORT_ROWS && (
                <p className="text-xs font-semibold text-rose-300">
                  Mỗi lần nhập tối đa {MAX_IMPORT_ROWS} dòng (hiện có {evaluations.length} dòng). Vui lòng chia nhỏ tệp.
                </p>
              )}

              {invalidRows.length > 0 && (
                <div className="flex max-h-64 flex-col gap-2.5 overflow-y-auto pr-1">
                  {invalidRows.map((row) => {
                    const joinSep = activeDelimiter || '|';
                    const draftLine = rowRawDrafts[row.rawIndex] ?? row.cells.join(joinSep);
                    return (
                      <div
                        key={row.rawIndex}
                        className="flex flex-col gap-2 rounded-xl border border-rose-500/50 bg-rose-500/10 p-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-rose-200">
                            Dòng #{row.displayRowNumber}: {row.errors.join(' ')}
                          </span>
                          <button
                            type="button"
                            onClick={() => ignoreRow(row.rawIndex)}
                            className="cursor-pointer rounded-lg border border-rose-400/35 bg-rose-950/60 px-2.5 py-1 text-[11px] font-bold text-rose-200 hover:bg-rose-900/70"
                          >
                            Bỏ qua dòng này
                          </button>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={draftLine}
                            onChange={(e) =>
                              setRowRawDrafts((prev) => ({
                                ...prev,
                                [row.rawIndex]: e.target.value,
                              }))
                            }
                            className="h-8 min-w-60 flex-1 rounded-lg border border-rose-400/40 bg-[#07080D] px-2.5 font-mono text-[11px] text-white outline-none focus:border-[#0EA5FF]"
                          />
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => applyEditedRow(row.rawIndex)}
                            className="h-8"
                          >
                            Áp dụng sửa dòng
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* 6. Kết quả xác thực từ máy chủ */}
          {serverPreview && (
            <section className="flex flex-col gap-3 rounded-xl border border-sky-400/30 bg-[#0B1020] p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-sky-300">
                  Kết quả kiểm tra trên máy chủ (đã che thông tin bí mật)
                </h3>
                <span className="font-mono text-[#DCE4F8]">
                  Hợp lệ {serverPreview.validCount}/{serverPreview.totalRows} · Lỗi {serverPreview.errorCount}
                </span>
              </div>

              {serverPreview.previewRows.length > 0 && (
                <div className="overflow-x-auto rounded-xl border border-white/10">
                  <table className="w-full min-w-[640px] text-left text-[11px]">
                    <thead className="border-b border-white/10 bg-[#07080D] uppercase text-[#566079]">
                      <tr>
                        <th className="px-3 py-2">Dòng</th>
                        <th className="px-3 py-2">Payload (đã che)</th>
                        <th className="px-3 py-2">Thông tin công khai</th>
                        <th className="px-3 py-2">Giá bán</th>
                        <th className="px-3 py-2">Giá vốn</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {serverPreview.previewRows.map((pr) => (
                        <tr key={pr.rowIndex}>
                          <td className="px-3 py-2 font-mono text-[#94A3B8]">#{pr.rowIndex + 1}</td>
                          <td className="px-3 py-2 font-mono text-[#DCE4F8]">
                            {JSON.stringify(pr.payloadMasked)}
                          </td>
                          <td className="px-3 py-2 font-mono text-emerald-300">
                            {JSON.stringify(pr.publicMetadata)}
                          </td>
                          <td className="px-3 py-2 font-mono text-amber-300">
                            {pr.price ? formatCurrency(pr.price) : '-'}
                          </td>
                          <td className="px-3 py-2 font-mono text-sky-300">
                            {pr.costPrice ? formatCurrency(pr.costPrice) : '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {serverPreview.errorRows.length > 0 && (
                <div className="flex flex-col gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-rose-200">
                  {serverPreview.errorRows.map((er) => (
                    <div key={er.rowIndex}>
                      Dòng #{er.rowIndex + 1}: {er.errors.join(' ')}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </AdminModal>
  );
}

export function InventoryBulkImportModal({
  open,
  onClose,
  products,
  defaultProductId,
  defaultPresetId,
  onImported,
}: InventoryBulkImportModalProps) {
  if (!open) return null;
  return (
    <InventoryBulkImportBody
      key={`${defaultProductId ?? ''}-${defaultPresetId ?? ''}`}
      onClose={onClose}
      products={products}
      defaultProductId={defaultProductId}
      defaultPresetId={defaultPresetId}
      onImported={onImported}
    />
  );
}
