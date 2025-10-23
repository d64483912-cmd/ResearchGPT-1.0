import { observable, action, toJS } from 'mobx';
import {
  MessageRoles,
  AgentMessageTypes,
  MessageRoleT,
  Attachment,
  UIMessageT,
  UserMessageT,
  AgentMessageT,
} from '@/lib/types';

export class MessageModel {
  readonly id: string;
  readonly role: MessageRoleT;
  readonly type: UIMessageT['type'];

  @observable accessor uiText: string | undefined;
  @observable accessor content: UIMessageT['content'];
  @observable.ref accessor files: Attachment[] | undefined;
  @observable accessor componentName: string | undefined;

  constructor(params: UIMessageT) {
    this.id = params.id;
    this.role = params.role;
    this.content = params.content;
    this.type = params.type;
    this.uiText = params.uiText;

    if (params.role === MessageRoles.user) {
      this.files = params.files;
    } else {
      this.componentName = params.componentName;
    }
  }

  @action.bound
  updateMessage(params: UIMessageT) {
    if (!this.content || this.role === MessageRoles.user) {
      this.content = params.content;
      return;
    }

    if (this.type === AgentMessageTypes.Text && params.type === AgentMessageTypes.Text) {
      this.content += params.content;
      this.uiText = params.uiText;
      return;
    }

    if (this.type === AgentMessageTypes.Component && params.type === AgentMessageTypes.Component) {
      this.content = {
        ...this.content,
        ...params.content,
      };
    }
  }

  toJSON(): UIMessageT {
    if (this.role === MessageRoles.user) {
      return {
        id: this.id,
        role: this.role,
        content: toJS(this.content),
        files: this.files,
        type: this.type as UserMessageT['type'],
        uiText: this.uiText,
      };
    }

    return {
      id: this.id,
      role: this.role,
      content: toJS(this.content),
      componentName: this.componentName as string,
      type: this.type as AgentMessageT['type'],
      uiText: this.uiText,
    };
  }

  copy(): MessageModel {
    return new MessageModel(this.toJSON());
  }
}
