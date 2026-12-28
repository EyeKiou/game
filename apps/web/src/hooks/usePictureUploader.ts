import { useCallback } from "react";
import { errorMessage, request } from "@/lib/api";
import { prepareQuestionImage } from "@/lib/image";

/**
 * Shrinks a picture in the browser, uploads it to the room and resolves to its link.
 * Hosts only: the upload needs the host token.
 */
export function usePictureUploader(code: string, token: string) {
  return useCallback(
    async (file: File, maxSide: number) => {
      const data = await prepareQuestionImage(file, maxSide);
      try {
        const { url } = await request<{ url: string }>(
          `/games/${code}/images`,
          {
            method: "POST",
            headers: { "x-host-token": token },
            body: JSON.stringify({ data }),
          },
        );
        return url;
      } catch (e) {
        throw new Error(errorMessage(e, "Could not upload that picture."));
      }
    },
    [code, token],
  );
}
