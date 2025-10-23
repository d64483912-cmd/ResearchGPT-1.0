import { Attachment, Base64EncodedImage, FileCodecI } from '../interfaces';

/**
 * Provides functionality for encoding image files into a base64-encoded format.
 */
export class ImageCodec implements FileCodecI {
  /**
   * Encodes an image file into a base64-encoded string.
   *
   * @param {Attachment} file The image file to be encoded. The file must include
   * both the data of the file (binary) and its MIME type.
   * @returns {Promise<Base64EncodedImage>} A promise that resolves to an object
   * containing the base64-encoded image data and its content type.
   */
  async encode(file: Attachment): Promise<Base64EncodedImage[]> {
    return [{
      contentType: 'base64_image',
      data: `data:${file.type};base64,${file.data}`,
    }];
  }
}
