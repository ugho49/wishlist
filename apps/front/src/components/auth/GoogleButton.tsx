import type { PropsWithChildren } from 'react';

import { useGoogleLogin } from '@react-oauth/google';

import { CustomIcon } from '../common/CustomIcon';
import { Button } from '../ui/button';

export type SocialButtonProps = {
  loading?: boolean;
  disabled?: boolean;
  onStart?: () => void;
  onSuccess: (code: string) => void;
  onError: () => void;
  iconSize?: number;
};

export const GoogleButton = ({
  loading,
  disabled,
  onSuccess,
  onError,
  onStart,
  iconSize,
  children,
}: PropsWithChildren<SocialButtonProps>) => {
  const size = iconSize ?? 23;
  const loginWithGoogle = useGoogleLogin({
    onSuccess: response => onSuccess(response.code),
    onError: () => onError(),
    flow: 'auth-code',
  });

  const handleClick = () => {
    onStart?.();
    loginWithGoogle();
  };

  return (
    <Button
      variant="outline"
      size="lg"
      fullWidth
      loading={loading}
      disabled={disabled}
      onClick={handleClick}
      className="border-border text-foreground"
    >
      <CustomIcon name="google" style={{ width: size, height: size }} />
      {children}
    </Button>
  );
};
