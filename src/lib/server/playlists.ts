import { field } from "./attempt.ts";

export const playlistFields = (form: FormData) => ({
  title: field(form, "title"),
  description: field(form, "description"),
  is_private: form.has("is_private"),
});
