import pdfParse from 'pdf-parse';
import { Attachment, Base64EncodedImage, EncodedText, FileCodecI } from '../interfaces';
 
/**
 * Provides functionality for encoding PDF files into a text format.
 */
export class PdfCodec implements FileCodecI {
  /** 
   * Encodes a PDF file into a text representation.
   *
   * @param {Attachment} file The PDF file to be encoded.
   * The file should be in the form of an Attachment object containing the PDF data.
   * @returns {Promise<EncodedText>} A promise that resolves to an EncodedText object
   * containing the text extracted from the PDF file.
   */
  async encode(file: Attachment): Promise<(EncodedText | Base64EncodedImage)[]> {
    const buffer = Buffer.from(file.data, 'base64');
    const pdfData = await pdfParse(buffer);
    const text = pdfData.text?.trim() || '';

    return [{
      contentType: 'text',
      data: text,
    }];
  }
}
