import Logo from '@/components/common/logo';
import { useCan } from '@/hooks/use-can';
import SessionUnverified from '@/auth-guard/session-unverified';
import { getAuthToken } from '@/lib/utils/auth';
import { Fragment, PropsWithChildren } from 'react';
import { Navigate } from 'react-router-dom';

const AuthGuard = ({ children }: PropsWithChildren) => {
    const { isLoading, isError, errorStatus, refetch } = useCan();

    if (isLoading)
        return (
            <section className="flex h-screen w-screen flex-col items-center justify-center">
                <Logo />
                <h4 className="mt-4">Verifying authentication...</h4>
                <p className="text-sm text-gray-500 mt-2">Please wait while we check your login status</p>
            </section>
        );

    if (isError) {
        // Only a rejected session (401) or a missing token means "log in again".
        // 429, 5xx and network failures must not look like a logout.
        if (errorStatus === 401 || !getAuthToken()) {
            return <Navigate to="/auth/login" replace />;
        }

        return <SessionUnverified onRetry={refetch} />;
    }

    return <Fragment>{children}</Fragment>;
};

export default AuthGuard;
