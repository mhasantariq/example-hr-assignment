import { ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { GlobalExceptionFilter } from './global-exception.filter';

describe('GlobalExceptionFilter', () => {
  const createHost = () => {
    const status = jest.fn().mockReturnThis();
    const json = jest.fn();
    const request = {
      headers: { 'x-correlation-id': 'cid-1' },
      url: '/api/test',
    };
    const response = { status, json };
    const host = {
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => response,
      }),
    } as unknown as ArgumentsHost;
    return { host, status, json };
  };

  it('formats HttpException payload', () => {
    const filter = new GlobalExceptionFilter();
    const { host, status, json } = createHost();
    filter.catch(
      new HttpException('Invalid input', HttpStatus.BAD_REQUEST),
      host,
    );
    expect(status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        errorCode: 'HTTP_ERROR',
        message: 'Invalid input',
        correlationId: 'cid-1',
        retriable: false,
      }),
    );
  });

  it('formats unknown errors as internal errors', () => {
    const filter = new GlobalExceptionFilter();
    const { host, status, json } = createHost();
    filter.catch(new Error('boom'), host);
    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        errorCode: 'INTERNAL_ERROR',
        message: 'Internal server error',
        retriable: true,
      }),
    );
  });
});
