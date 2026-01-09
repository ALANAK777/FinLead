import { supabase } from "../config/supabase";
import * as FileSystem from "expo-file-system";
import { decode } from "base64-arraybuffer";

/**
 * Uploads a user's avatar image to Supabase Storage.
 * @param {string} userId The ID of the user.
 * @param {string} fileUri The local URI of the image file to upload (e.g., from an image picker).
 * @returns {Promise<string|null>} A promise that resolves to the public URL of the uploaded image, or null on failure.
 */
export const uploadAvatar = async (userId, fileUri) => {
  if (!fileUri) {
    console.error("No file URI provided for upload.");
    return null;
  }

  try {
    // Read the file from the local file system as a base64 string
    const base64 = await FileSystem.readAsStringAsync(fileUri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    // Define the file path in Supabase Storage.
    // Using a timestamp ensures that new uploads don't overwrite old ones if the name is the same.
    const filePath = `avatars/${userId}-${Date.now()}.png`;
    const contentType = "image/png";

    // Upload the file to the 'avatars' bucket in Supabase Storage.
    // The base64 string must be decoded into an ArrayBuffer for the upload.
    const { data, error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(filePath, decode(base64), { contentType });

    if (uploadError) {
      throw uploadError;
    }

    // Get the public URL of the uploaded file.
    const {
      data: { publicUrl },
    } = supabase.storage.from("avatars").getPublicUrl(filePath);

    return publicUrl;
  } catch (error) {
    console.error("Error uploading avatar:", error.message);
    return null;
  }
};
