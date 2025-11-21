// lib/errorHandler.ts

/**
 * Simple error handler that converts any error into a user-friendly message
 * @param error - The error object (can be Error, string, or any)
 * @param defaultMessage - Optional default message if error is undefined
 * @returns User-friendly error message string
 */
export function getErrorMessage(error: any, defaultMessage: string = 'An error occurred'): string {
  if (!error) return defaultMessage;
  
  if (typeof error === 'string') return error;
  
  if (error instanceof Error) return error.message;
  
  if (error.message) return error.message;
  
  return defaultMessage;
}

/**
 * Handle Contentful errors with specific messages
 * @param error - The error object
 * @param contentTypeId - The content type ID (optional)
 * @throws Error with appropriate message
 */
export function handleContentfulError(error: any, contentTypeId?: string): never {
  if (error.status === 401) {
    throw new Error(
      'Invalid or expired CMA token. Please update CONTENTFUL_CMA_TOKEN in your .env file.'
    );
  }

  if (error.status === 404) {
    const message = contentTypeId
      ? `Content type '${contentTypeId}' not found or entry does not exist.`
      : 'Resource not found.';
    throw new Error(message);
  }

  if (error.status === 422) {
    throw new Error(
      'Validation failed: Check that all required fields are provided and field names match your content type.'
    );
  }

  if (error.message?.includes('Unknown field')) {
    throw new Error(
      'Field mismatch: Make sure your Contentful content type has all the specified fields.'
    );
  }

  if (error.status === 429) {
    throw new Error('Rate limit exceeded. Please try again later.');
  }

  const errorMessage = error.message || 'Unknown error';
  const errorDetails = error.details ? JSON.stringify(error.details) : '';
  throw new Error(`Contentful operation failed: ${errorMessage} ${errorDetails}`);
}
