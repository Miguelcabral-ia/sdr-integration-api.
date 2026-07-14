import { MetricsService } from './metrics.service';

describe('MetricsService', () => {
  it('expõe http_requests_total e http_request_duration_seconds após registrar uma requisição', async () => {
    const metrics = new MetricsService();

    metrics.recordHttpRequest('GET', 'CrmController#listContacts', 200, 0.123);

    const output = await metrics.registry.metrics();

    expect(output).toContain('http_requests_total');
    expect(output).toContain('method="GET"');
    expect(output).toContain('route="CrmController#listContacts"');
    expect(output).toContain('status="200"');
    expect(output).toContain('http_request_duration_seconds');
  });
});
