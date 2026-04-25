import { CallHandler, ExecutionContext } from '@nestjs/common';
import { of } from 'rxjs';
import { CorrelationIdInterceptor } from './correlation-id.interceptor';

describe('CorrelationIdInterceptor', () => {
  const createContext = (header?: string) => {
    const request = { headers: { 'x-correlation-id': header } };
    const setHeader = jest.fn();
    const context = {
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => ({ setHeader }),
      }),
    } as unknown as ExecutionContext;
    return { context, request, setHeader };
  };

  it('reuses incoming correlation id', (done) => {
    const interceptor = new CorrelationIdInterceptor();
    const { context, request, setHeader } = createContext('incoming-id');
    const next: CallHandler = { handle: () => of('ok') };
    interceptor.intercept(context, next).subscribe(() => {
      expect((request as { correlationId?: string }).correlationId).toBe(
        'incoming-id',
      );
      expect(setHeader).toHaveBeenCalledWith('x-correlation-id', 'incoming-id');
      done();
    });
  });

  it('generates correlation id when missing', (done) => {
    const interceptor = new CorrelationIdInterceptor();
    const { context, request, setHeader } = createContext();
    const next: CallHandler = { handle: () => of('ok') };
    interceptor.intercept(context, next).subscribe(() => {
      const correlationId = (request as { correlationId?: string })
        .correlationId;
      expect(typeof correlationId).toBe('string');
      expect(correlationId?.length).toBeGreaterThan(0);
      expect(setHeader).toHaveBeenCalledWith('x-correlation-id', correlationId);
      done();
    });
  });
});
