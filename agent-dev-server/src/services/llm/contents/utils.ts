import { ChatContentT } from './chat-content';

export function groupContentsByType(contents: ChatContentT[]): ChatContentT[][] {
  const groupedContents: ChatContentT[][] = [];
  let currentGroup: ChatContentT[] = [];

  contents.forEach((item) => {
    if (currentGroup.length === 0 || currentGroup[currentGroup.length - 1].type === item.type) {
      currentGroup.push(item);
    } else {
      groupedContents.push(currentGroup);
      currentGroup = [item];
    }
  });

  if (currentGroup.length > 0) {
    groupedContents.push(currentGroup);
  }

  return groupedContents;
}
