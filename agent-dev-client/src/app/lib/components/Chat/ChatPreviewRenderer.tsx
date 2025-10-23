import { FC } from 'react';
import { Chat } from './Chat';
import { useParams } from 'react-router-dom';
import { AgentConfigurationType } from '@/lib/types/components';

export const ChatPreviewRenderer: FC = () => {
  const { configurationId, type = 'published' } = useParams();
  return <Chat configId={configurationId!} type={type as AgentConfigurationType} />;
};
