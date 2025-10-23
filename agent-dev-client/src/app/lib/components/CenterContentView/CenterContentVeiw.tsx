import { FC, PropsWithChildren } from 'react';

export const CenterContentView: FC<PropsWithChildren> = ({ children }) => {
  return (
    <div className="h-full w-full flex items-center justify-center flex-col p-4">{children}</div>
  );
};
