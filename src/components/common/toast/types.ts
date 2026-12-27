export type TToastType = "success" | "error" | "warning" | "info" | "loading";

export type TToastBadge = "success" | "error" | "like" | "comment" | "follow" | "repost" | "order";

export interface IToastAction {
  label: string;
  onClick: () => void;
}

export interface IToastLeadingMedia {
  src?: string | null;
  alt?: string;
  fallbackText?: string; // Chữ cái đầu nếu user chưa có avatar (VD: "M")
  shape?: "circle" | "rounded"; // "circle" (Avatar 32px) | "rounded" (Ảnh sản phẩm 36px)
  badge?: TToastBadge; // Huy hiệu nhỏ 14px đính ở góc dưới ảnh/avatar
}

export interface IAppToastOptions {
  id?: string | number;
  title?: string; // Tiêu đề chính hoặc tên User/Shop in đậm
  description?: string; // Dòng mô tả phụ bên dưới
  duration?: number;
  media?: IToastLeadingMedia; // Nếu truyền media -> Vùng Trái hiện Ảnh/Avatar thay cho Icon 18px
  thumbnailUrl?: string | null; // Nếu truyền thumbnailUrl -> Vùng Phải hiện ảnh vuông 36x36px
  action?: IToastAction; // Nếu truyền action -> Vùng Phải hiện nút bấm pill [ ... ]
}
