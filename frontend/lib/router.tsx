/**
 * Lớp tương thích react-router-dom -> Next.js router.
 * Giúp giữ nguyên 100% code UI/chức năng của nhánh main (Vite + react-router-dom)
 * khi chạy trên Next.js.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import NextLink from 'next/link';
import { useRouter } from 'next/router';

type NavigateOptions = { replace?: boolean; state?: any };

// Lưu "location.state" giữa các lần điều hướng (Next router không hỗ trợ state)
let pendingState: { path: string; state: any } | null = null;

const getPathname = (asPath: string) => (asPath || '/').split(/[?#]/)[0] || '/';

export function useNavigate() {
  const router = useRouter();
  return useCallback(
    (to: string | number, options: NavigateOptions = {}) => {
      if (typeof to === 'number') {
        if (to < 0) router.back();
        return;
      }
      pendingState = options.state !== undefined ? { path: getPathname(to), state: options.state } : null;
      if (options.replace) router.replace(to);
      else router.push(to);
    },
    [router]
  );
}

export function useLocation() {
  const router = useRouter();
  const pathname = getPathname(router.asPath);
  const search = router.asPath.includes('?') ? '?' + router.asPath.split('?')[1].split('#')[0] : '';
  const [state] = useState<any>(() => {
    if (pendingState && pendingState.path === pathname) {
      const s = pendingState.state;
      pendingState = null;
      return s;
    }
    return null;
  });
  return { pathname, search, hash: '', state };
}

export function useParams<T = Record<string, string>>(): T {
  const router = useRouter();
  const params: Record<string, string> = {};
  Object.entries(router.query || {}).forEach(([k, v]) => {
    params[k] = Array.isArray(v) ? v[0] : (v as string);
  });

  // Fallback lấy dynamic params từ asPath khi tải trang static export (dist/index.html)
  if (router.pathname && router.pathname.includes('[') && router.asPath) {
    const cleanPath = getPathname(router.asPath);
    const patternParts = router.pathname.split('/');
    const pathParts = cleanPath.split('/');
    if (patternParts.length === pathParts.length) {
      patternParts.forEach((part, idx) => {
        const match = part.match(/^\[(.+)\]$/);
        if (match && !params[match[1]] && pathParts[idx] && pathParts[idx] !== part) {
          params[match[1]] = decodeURIComponent(pathParts[idx]);
        }
      });
    }
  }

  return params as unknown as T;
}

export function useSearchParams(): [URLSearchParams, (next: any, opts?: NavigateOptions) => void] {
  const router = useRouter();
  const search = router.asPath.includes('?') ? router.asPath.split('?')[1].split('#')[0] : '';
  const searchParams = useMemo(() => new URLSearchParams(search), [search]);
  const setSearchParams = useCallback(
    (next: any, opts: NavigateOptions = {}) => {
      const value = typeof next === 'function' ? next(new URLSearchParams(search)) : next;
      const qs = new URLSearchParams(value).toString();
      const url = getPathname(router.asPath) + (qs ? `?${qs}` : '');
      if (opts.replace) router.replace(url, undefined, { shallow: true, scroll: false });
      else router.push(url, undefined, { shallow: true, scroll: false });
    },
    [router, search]
  );
  return [searchParams, setSearchParams];
}

type LinkProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  to: string;
  replace?: boolean;
  state?: any;
};

export const Link = React.forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { to, replace, state, children, onClick, ...rest },
  ref
) {
  return (
    <NextLink href={to} replace={replace} passHref>
      <a
        ref={ref}
        {...rest}
        onClick={(e) => {
          if (state !== undefined) pendingState = { path: getPathname(to), state };
          onClick?.(e);
        }}
      >
        {children}
      </a>
    </NextLink>
  );
});

type NavLinkProps = Omit<LinkProps, 'className'> & {
  end?: boolean;
  className?: string | ((args: { isActive: boolean }) => string);
};

export function NavLink({ to, end, className, ...rest }: NavLinkProps) {
  const router = useRouter();
  const pathname = getPathname(router.asPath);
  const target = getPathname(to);
  const isActive =
    pathname === target || (!end && target !== '/' && pathname.startsWith(target.endsWith('/') ? target : target + '/'));
  const cls = typeof className === 'function' ? className({ isActive }) : `${className || ''}${isActive ? ' active' : ''}`;
  return <Link to={to} className={cls} aria-current={isActive ? 'page' : undefined} {...rest} />;
}

export function Navigate({ to, replace, state }: { to: string; replace?: boolean; state?: any }) {
  const navigate = useNavigate();
  useEffect(() => {
    navigate(to, { replace, state });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to]);
  return null;
}
