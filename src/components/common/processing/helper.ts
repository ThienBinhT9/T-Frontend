import { AppProgressOptions, progressDialogRef } from ".";

export const showAppProcessing = (options?: AppProgressOptions) => {
  progressDialogRef.current?.show(options);
};

export const hideAppProcessing = () => {
  progressDialogRef.current?.hide();
};

export async function withAppProcessFunc<T>(
  callback: () => Promise<T>,
  options?: AppProgressOptions,
): Promise<T> {
  try {
    showAppProcessing(options);
    const result = await callback();
    return Promise.resolve(result);
  } catch (error) {
    return Promise.reject(error);
  } finally {
    hideAppProcessing();
  }
}
