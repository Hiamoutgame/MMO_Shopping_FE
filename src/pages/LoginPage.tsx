import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { readApiError } from '../common/libs/apiError';
import { safeReturnTo } from '../common/libs/returnTo';
import { loginSchema } from '../common/libs/validation';
import { useAuthStore } from '../common/stores/useAuthStore';
import { useCartStore } from '../common/stores/useCartStore';
import { identityApi } from '../common/apis/identityApi';
import { mapAuthAccountToUser } from '../common/mapping/identity';
import { Button } from '../components/Button/Button';
import { Input } from '../components/Input/Input';
import { APP_CONSTANTS } from '../common/const/app';

export default function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const setAuth = useAuthStore((state) => state.setAuth);

  const [formData, setFormData] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const result = loginSchema.safeParse(formData);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        if (issue.path[0]) {
          fieldErrors[issue.path[0] as string] = issue.message;
        }
      });
      setErrors(fieldErrors);
      return;
    }

    setLoading(true);
    try {
      const auth = await identityApi.login(result.data);
      const tokens = auth.tokens;
      const user = mapAuthAccountToUser(auth.account);
      setAuth(user, {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresIn: tokens.expiresIn,
      });

      if (user.role !== 'admin') {
        await useCartStore.getState().syncPendingItems();
      }

      const returnTo = safeReturnTo(searchParams.get('returnTo'));
      const defaultRoute =
        user.role === 'admin' ? APP_CONSTANTS.ROUTES.ADMIN : APP_CONSTANTS.ROUTES.PRODUCTS;
      navigate(returnTo || defaultRoute, { replace: true });
    } catch (error) {
      setErrors({ password: readApiError(error, 'Đăng nhập thất bại.') });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="galaxy-glass w-full rounded-2xl p-7 sm:p-8 flex flex-col gap-6">
      <div className="flex flex-col gap-1 text-center">
        <h1 className="text-2xl font-extrabold text-[#f1f5ff]">Đăng nhập</h1>
        <p className="text-sm text-[#b4c2e0]">
          Truy cập giỏ hàng, ví và lịch sử đơn hàng của bạn
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <label className="text-xs font-bold text-[#9fb0d4] uppercase tracking-wider">
            Email
          </label>
          <Input
            type="email"
            placeholder="email@example.com"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          />
          {errors.email && <span className="text-xs font-medium text-rose-300">{errors.email}</span>}
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex justify-between items-center">
            <label className="text-xs font-bold text-[#9fb0d4] uppercase tracking-wider">
              Mật khẩu
            </label>
            <Link to={APP_CONSTANTS.ROUTES.CONTACT} className="text-xs font-semibold text-sky-300 hover:underline">
              Quên mật khẩu?
            </Link>
          </div>
          <Input
            type="password"
            placeholder="Nhập mật khẩu"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
          />
          {errors.password && <span className="text-xs font-medium text-rose-300">{errors.password}</span>}
        </div>

        <Button type="submit" size="lg" variant="primary" className="w-full mt-2" disabled={loading}>
          {loading ? 'Đang xử lý...' : 'Đăng nhập'}
        </Button>
      </form>

      <div className="text-center text-xs text-[#b4c2e0] pt-4 border-t border-sky-300/15">
        Chưa có tài khoản?{' '}
        <Link to={APP_CONSTANTS.ROUTES.REGISTER} className="text-sky-300 font-bold hover:underline">
          Đăng ký ngay
        </Link>
      </div>
    </div>
  );
}
