import { t } from "../i18n/t";
import { createDownloads } from "../utils/materialDownloads";
import { getApiErrorMessage } from "../utils/safe";
import { materialDisk } from "./materialDisk";
import { getMaterialLink } from "./materials";

/** The app's downloads and saved files. They go on whatever screen is open. */
export const materialDownloads = createDownloads({
  getLink: getMaterialLink,
  disk: materialDisk,
  messageOf: (error) =>
    error?.isAxiosError ? getApiErrorMessage(error) : t("The download stopped. Check your connection and try again."),
  incomplete: () => t("The file did not arrive whole. Please try again."),
});
