import { httpClient } from './httpClient';
import { API_PATHS } from '../const/apiPath';
import type {
  AdminCampaignDto,
  AdminCampaignRequestDto,
  BuffPricingSettings,
  BuffRequestDto,
  CalculatePriceRequest,
  CampaignDto,
  CampaignLifecycleAction,
  CreateBuffRequest,
  CreateCampaignRequest,
  MyRequestDto,
  PriceCalculationDto,
  ProviderServiceDto,
  RepriceResult,
  UpdateCampaignRequest,
  UpdateRequestStatusRequest,
} from '../models/chungSuc';

// BE gọi sang nhà cung cấp nên chậm hơn API thường.
const PROVIDER_TIMEOUT_MS = 40000;

export const chungSucApi = {
  activeCampaigns(): Promise<CampaignDto[]> {
    return httpClient.get<CampaignDto[]>(API_PATHS.CAMPAIGNS.ACTIVE);
  },

  campaign(id: string): Promise<CampaignDto> {
    return httpClient.get<CampaignDto>(API_PATHS.CAMPAIGNS.DETAIL(id));
  },

  createRequest(campaignId: string, payload: CreateBuffRequest): Promise<BuffRequestDto> {
    return httpClient.post<BuffRequestDto>(API_PATHS.CAMPAIGNS.CREATE_REQUEST(campaignId), payload);
  },

  myRequests(): Promise<MyRequestDto[]> {
    return httpClient.get<MyRequestDto[]>(API_PATHS.CAMPAIGNS.MY_REQUESTS);
  },

  cancelRequest(requestId: string): Promise<BuffRequestDto> {
    return httpClient.post<BuffRequestDto>(API_PATHS.CAMPAIGNS.CANCEL_REQUEST(requestId));
  },

  calculatePrice(payload: CalculatePriceRequest): Promise<PriceCalculationDto> {
    return httpClient.post<PriceCalculationDto>(API_PATHS.PRICING.CALCULATE, payload);
  },
};

export const adminChungSucApi = {
  campaigns(): Promise<AdminCampaignDto[]> {
    return httpClient.get<AdminCampaignDto[]>(API_PATHS.CAMPAIGNS.ADMIN_LIST);
  },

  providerServices(): Promise<ProviderServiceDto[]> {
    return httpClient.get<ProviderServiceDto[]>(API_PATHS.CAMPAIGNS.PROVIDER_SERVICES, {
      timeout: PROVIDER_TIMEOUT_MS,
    });
  },

  pricingSettings(): Promise<BuffPricingSettings> {
    return httpClient.get<BuffPricingSettings>(API_PATHS.CAMPAIGNS.PRICING_SETTINGS);
  },

  // BE hỏi lại nhà cung cấp để tính giá mọi gói.
  updatePricingSettings(payload: BuffPricingSettings): Promise<RepriceResult> {
    return httpClient.patch<RepriceResult>(API_PATHS.CAMPAIGNS.PRICING_SETTINGS, payload, {
      timeout: PROVIDER_TIMEOUT_MS,
    });
  },

  createCampaign(payload: CreateCampaignRequest): Promise<AdminCampaignDto> {
    return httpClient.post<AdminCampaignDto>(API_PATHS.CAMPAIGNS.LIST, payload);
  },

  updateCampaign(id: string, payload: UpdateCampaignRequest): Promise<AdminCampaignDto> {
    return httpClient.patch<AdminCampaignDto>(API_PATHS.CAMPAIGNS.DETAIL(id), payload);
  },

  runLifecycle(id: string, action: CampaignLifecycleAction): Promise<AdminCampaignDto> {
    return httpClient.post<AdminCampaignDto>(API_PATHS.CAMPAIGNS.LIFECYCLE(id, action));
  },

  requests(campaignId: string): Promise<AdminCampaignRequestDto[]> {
    return httpClient.get<AdminCampaignRequestDto[]>(API_PATHS.CAMPAIGNS.PARTICIPANTS(campaignId));
  },

  updateRequestStatus(
    requestId: string,
    payload: UpdateRequestStatusRequest,
  ): Promise<AdminCampaignRequestDto> {
    return httpClient.patch<AdminCampaignRequestDto>(
      API_PATHS.CAMPAIGNS.REQUEST_STATUS(requestId),
      payload,
    );
  },

  deleteCampaign(id: string): Promise<{ id: string }> {
    return httpClient.delete<{ id: string }>(API_PATHS.CAMPAIGNS.DETAIL(id));
  },
};
