import { createNavigation } from "next-intl/navigation";
import { routing } from "@/config/i18n";

export const { Link, redirect, permanentRedirect, useRouter, usePathname, getPathname } =
  createNavigation(routing);
