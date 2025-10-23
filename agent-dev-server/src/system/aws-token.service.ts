type AWSTokenServiceParams = {
  url: string;
  accessKey: string;
};

export class AWSTokenService {

  constructor(private readonly params: AWSTokenServiceParams) {}

  async getToken() {
    const response = await fetch(`${this.params.url}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        accessKey: this.params.accessKey,
      }),
    });

    const data = await response.json() as { accessKeyId: string, secretAccessKey: string, sessionToken: string, expiration: string, region: string };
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
