import { Attachment, EncodedText, FileCodecI } from '../interfaces';

/**
 * Provides encoding functionality for text-based files.
 */
export class TextCodec implements FileCodecI {
  /**
   * Encodes a given file attachment into a text-based format.
   *
   * @param {Attachment} file The file attachment to be encoded.
   * @returns {Promise<EncodedText>} A promise that resolves to the encoded text object,
   *                                  including the content type and the data as a string.
   */
  async encode(file: Attachment): Promise<EncodedText[]> {
    return [{
      contentType: 'text',
      data: file.data?.toString() || '(empty)',
    }];
  }
}
