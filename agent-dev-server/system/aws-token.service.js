// Makes POST request to /token endpoint of the model API
const axios = require('axios');

class AWSTokenService {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
  }

  async getToken() {
    const response = await axios.post(`${this.baseUrl}/token`, {
      accessKey: process.env.MODEL_ACCESS_KEY,
    });

    const { data } = response;
    const { accessKeyId, secretAccessKey, sessionToken, expiration, region } = data;

    return {
      accessKeyId,
      secretAccessKey,
      sessionToken,
      expiration,
      region,
    };
  }
}

module.exports = { AWSTokenService }; 