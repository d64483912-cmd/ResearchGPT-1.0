import { textExtensions } from '../util/extensions';
import { Attachment, AttachmentExtended, FileCodecI } from './interfaces';

import { PdfCodec } from './codecs/pdf-codec';
import { ExcelCodec } from './codecs/excel-codec';
import { WordCodec } from './codecs/word-codec';
import { TextCodec } from './codecs/text-codec';
import { ImageCodec } from './codecs/image-codec';

const imageExtensions = ['png', 'jpg', 'jpeg'];
const wordExtensions = ['doc', 'docx'];
const excelExtensions = ['xlsx'];

export type ConvertFilesResult = Array<AttachmentExtended>;

const textCodec = new TextCodec();
const wordCodec = new WordCodec();
const excelCodec = new ExcelCodec();
const imageCodec = new ImageCodec();

/**
 * Codec for each supported extension
 */
const codecMap: { [extension: string]: FileCodecI } = {
  pdf: new PdfCodec(),
};

wordExtensions.forEach((ext) => {
  codecMap[ext] = wordCodec;
});
excelExtensions.forEach((ext) => {
  codecMap[ext] = excelCodec;
});
textExtensions.forEach((ext) => {
  codecMap[ext] = textCodec;
});
imageExtensions.forEach((ext) => {
  codecMap[ext] = imageCodec;
});

/**
 * Provides functionality to encode files into a format compatible with LLM.
 * It utilizes different codecs based on file extensions to convert files into
 * a unified format for processing.
 * @see codecMap
 */
class FileContentEncoder {
  /**
     * Encodes each file content using the appropriate codec based on the file extension.
     * @param {Attachment[]} files - The files to be encoded.
     * @returns {Promise<ConvertFilesResult>} A promise that resolves to an array
     * of `AttachmentExtended` objects.
     * @throws {Error} Throws an error if the file extension is not supported.
     */
  async encodeFiles(files: Attachment[]): Promise<ConvertFilesResult> {
    const results = await Promise.all(files.map((file) => this.encode(file)));
    return results.filter(Boolean) as ConvertFilesResult;
  }

  /**
     * Encodes a single file's content using the appropriate codec based on the file extension.
     * @param {Attachment} file - The file to be encoded.
     * @returns {Promise<AttachmentExtended>} A promise that resolves to
     * an `AttachmentExtended` object.
     * @throws {Error} Throws an error if the file extension is not supported.
     */
  async encode(file: Attachment): Promise<AttachmentExtended> {
    const extension = file.name.split('.').pop()?.toLowerCase();
    const codec = codecMap[extension];
    if (!codec) {
      throw new Error(`${extension} is not supported`);
    }

    const content = await codec.encode(file);
    return {
      ...file,
      llmEncoded: content,
    };
  }
}

export default FileContentEncoder;
