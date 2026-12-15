import type { ComponentType } from 'react';
import {
  AxvIcon,
  ChinaInTimeIcon,
  DshConsoleIcon,
  PeekLlmIcon,
  XSpaceIcon,
} from './ProjectIcons';

export interface Project {
  repo: string;
  title: string;
  description: string;
  href: string;
  Icon: ComponentType;
}

export interface ProjectGroup {
  title: string;
  projects: Project[];
}

// Display order is editorial. Each row links to the experience or guide,
// with a separate source link derived from the repository name.
export const projectGroups: ProjectGroup[] = [
  {
    title: 'Live Demos',
    projects: [
      {
        repo: 'threejs-x-space',
        title: 'Three.js X Space',
        description: 'Explore interactive 3D worlds and machines.',
        href: 'https://cofy-x.github.io/threejs-x-space/',
        Icon: XSpaceIcon,
      },
      {
        repo: 'peek-llm',
        title: 'Peek LLM',
        description: 'See how language models work, layer by layer.',
        href: 'https://cofy-x.github.io/peek-llm/',
        Icon: PeekLlmIcon,
      },
      {
        repo: 'china-in-time',
        title: 'China in Time',
        description: 'Walk through scenes from Chinese history.',
        href: 'https://cofy-x.github.io/china-in-time/',
        Icon: ChinaInTimeIcon,
      },
    ],
  },
  {
    title: 'Developer Tools',
    projects: [
      {
        repo: 'axv',
        title: 'AXV',
        description: 'A personal cloud workstation for VMs and coding agents.',
        href: 'https://github.com/cofy-x/axv/blob/main/docs/usage.md',
        Icon: AxvIcon,
      },
      {
        repo: 'dsh-console',
        title: 'DSH Console',
        description: 'A terminal workbench for DeepSeek Harness.',
        href: 'https://dsh-console.cofy-x.space/',
        Icon: DshConsoleIcon,
      },
    ],
  },
];
