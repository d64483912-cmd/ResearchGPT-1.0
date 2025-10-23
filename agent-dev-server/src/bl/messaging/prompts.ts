import dedent from 'dedent';
import { MessagingMode } from '../../types';

export const createRealtimePrompt = (instruction: string, mode: MessagingMode, renderedMessages: string) => dedent`
${instruction}

<general_rules>
These rules should be followed unless explicitly overridden by the instructions in the other sections
- AssistantVoice must be included in the response
- AssistantVoice is not displayed as UI component when called, it is a tool representing assistant voice
- AssistantVoice must be accompanied by a visible UI component OR text - user may have audio disabled and cannot hear assistant's voice.
This component or text not necessarily have exactly the same content as the AssistantVoice, but it should be visible and functional
- You MUST NOT make up any information. If you don't know the answer or tool call has failed - inform the user about it
- You MUST NOT provide the same text that is previously provided in called tools, stop in this case
- When you are done generating the response **you MUST** call the FinishOutput tool. 

${mode === MessagingMode.Website ? '- Prefer to update the existing UI component instead of creating a new one. To update the existing component, use the component id from the previous response.' : ''}
</general_rules>

<currently_rendered_components>
${renderedMessages}
</currently_rendered_components>
`;