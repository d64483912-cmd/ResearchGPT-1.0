import { FC } from 'react';
import { ComponentConfigT, McpConfigT } from '@/lib/types';

class ComponentRegistry {
  private configs: (ComponentConfigT | McpConfigT)[] = [];
  private components: Record<string, FC<any>> = {};

  register<P>(config: ComponentConfigT | McpConfigT, component: FC<P>) {
    if (this.components[config.name]) {
      console.warn(`Component ${config.name} is already registered.`);
      return;
    }
    this.configs.push(config);
    this.components[config.name] = component;
  }

  getConfigs() {
    return this.configs;
  }

  getComponents() {
    return this.components;
  }
}

const registry = new ComponentRegistry();

export function registerComponent(config: ComponentConfigT | McpConfigT) {
  return function <P>(component: FC<P>): FC<P> {
    registry.register(config, component);
    return component;
  };
}

export function getRegisteredConfigs() {
  return registry.getConfigs();
}

export function getRegisteredComponents() {
  return registry.getComponents();
}
