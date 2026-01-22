import { Client } from '@elastic/elasticsearch';

const client = new Client({ node: 'http://localhost:9200' });

async function getFeature64() {
  try {
    const result = await client.get({
      index: 'features',
      id: '64'
    });
    console.log(JSON.stringify(result._source, null, 2));
  } catch (error) {
    console.error('Error:', error.meta?.body?.error || error.message);
  }
  await client.close();
}

getFeature64();
