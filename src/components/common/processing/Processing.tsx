"use client";

import { Loader2 } from "lucide-react";
import { createRef, forwardRef, useImperativeHandle, useState } from "react";

export type AppProgressOptions = {
  description?: string;
};

export type ProgressDialogRef = {
  show(options?: AppProgressOptions): void;
  hide(): void;
};

type ProgressState = {
  visible: boolean;
  description?: string;
};

const ProgressDialogComponent = forwardRef(function ProgressDialogComponent(_, ref) {
  const [state, setState] = useState<ProgressState>({ visible: false });

  useImperativeHandle(
    ref,
    () => ({
      show: (options?: AppProgressOptions) => {
        setState({
          visible: true,
          description: options?.description,
        });
      },
      hide: () => {
        setState({ visible: false });
      },
    }),
    [],
  );

  if (!state.visible) return null;

  return (
    <div className="absolute inset-0 items-center justify-center bg-black/30">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
      {state.description && (
        <p className="text-xs text-muted-foreground leading-relaxed -mt-1">{state.description}</p>
      )}
    </div>
  );
});

export const progressDialogRef = createRef<ProgressDialogRef>();
export const Progressing = () => <ProgressDialogComponent ref={progressDialogRef} />;
