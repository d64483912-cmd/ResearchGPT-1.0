
import { parseArgs } from "node:util";

const parsedArgs = parseArgs({
  args: process.argv.slice(2),
  options: {
    dev: {
      type: "boolean",
    },
  },
});

type SecretsConfiguration = {
};

class Settings {    
  /**
   * Default values for env variables
   */
  configuration: SecretsConfiguration = {
  } as SecretsConfiguration;

  getSecret(key) {
    return this.configuration[key] || process.env[key];
  }

  getBooleanSecret(key) {
    return this.configuration[key] === 'true' || this.configuration[key] === 1;
  }

  isLocal() {
    return !process.env.ENV || process.env.ENV === 'local';
  }

  isDev() {
    return Boolean(parsedArgs.values.dev);
  }

  isProd() {
    return process.env.ENV === 'production';
  }


  getAppName() {
    if (this.isLocal()) {
      return 'agent-local';
    }
    if (this.isDev()) {
      return 'agent-preview';
    }
    return 'agent-prod';
  }

  async load() {
    if (this.isLocal()) {
      require('dotenv').config({ override: true });
    }
    Object.assign(this.configuration, process.env);
  }
}

export default Settings;
