import { api } from "./api";

export async function uploadGroupAvatar(uri: string) {
  const filename = uri.split("/").pop() || `group-${Date.now()}.jpg`;
  const ext = filename.split(".").pop()?.toLowerCase();

  const mimeType =
    ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";

  const formData = new FormData();

  formData.append("image", {
    uri,
    name: filename,
    type: mimeType,
  } as any);

  const res = await api.post("/api/uploads/group-avatar", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return res.data?.data?.avatarUrl as string;
}
