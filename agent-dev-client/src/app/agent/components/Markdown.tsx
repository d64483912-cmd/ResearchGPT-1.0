import React, { HTMLAttributes, DetailedHTMLProps, ReactNode, ReactElement } from 'react';

import ReactMarkdown from 'react-markdown';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { ErrorBoundary } from 'react-error-boundary';

type Props = {
  text: string;
  className?: string;
};

const rehypePlugins = [rehypeRaw];
const remarkPlugins = [remarkParse, remarkRehype, remarkGfm];

const LinkRenderer = (props: HTMLAttributes<HTMLAnchorElement>) => {
  return (
    <a
      {...props}
      className="text-link hover:text-link-hover underline break-words break-all"
      target="_blank"
    />
  );
};

export const Markdown: React.FC<Props> = ({ text, className }) => {    
  return (
    <ErrorBoundary
      onError={(error) => {
        console.error(error);
      }}
      fallback={<p>{text}</p>}
    >
      <article className="markdown prose prose-zinc prose-invert w-full max-w-full">        
        <ReactMarkdown
          components={{
            a: LinkRenderer,
          }}
          rehypePlugins={rehypePlugins}
          remarkPlugins={remarkPlugins}
          className={className}
        >
          {text || ''}
        </ReactMarkdown>
      </article>
    </ErrorBoundary>
  );
};

export default Markdown;
