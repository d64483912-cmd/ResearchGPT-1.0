export type Attachment = {
  type: string;
  name: string;
  data: string;
  updateTms: number;
};

export type AttachmentTextBlock = {
  type: 'text';
  text: string;
};

export type AttachmentImageBlock = {
  type: 'base64_image';
  image_url: {
    url: string;
  };
};

export type AttachmentLlmContent = AttachmentTextBlock | AttachmentImageBlock;
