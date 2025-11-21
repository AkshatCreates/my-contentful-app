// app/api/contentful/[contentType]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createEntry, getEntries } from '@/lib/contentful';
import { getErrorMessage } from '@/lib/errorHandler';

/**
 * GET handler - Fetch all entries of a content type
 * Supports pagination, sorting, filtering, and search
 * 
 * Query parameters:
 * - limit: number of entries to return (default: 100)
 * - skip: number of entries to skip (default: 0)
 * - order: field to sort by (e.g., 'sys.createdAt' or '-sys.createdAt')
 * - search: search query across all fields
 * - filter[fieldName]: filter by specific field value
 * 
 * Example: /api/contentful/student?limit=10&skip=0&order=-sys.createdAt&search=john
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ contentType: string }> }
) {
  try {
    const { contentType } = await context.params;
    const searchParams = request.nextUrl.searchParams;

    // Parse query parameters
    const limit = Number.parseInt(searchParams.get('limit') || '100');
    const skip = Number.parseInt(searchParams.get('skip') || '0');
    const order = searchParams.get('order') || undefined;
    const search = searchParams.get('search') || undefined;

    // Parse filters (any parameter starting with 'filter[')
    const filters: Record<string, any> = {};
    for (const [key, value] of searchParams.entries()) {
      if (key.startsWith('filter[') && key.endsWith(']')) {
        const fieldName = key.slice(7, -1);
        filters[fieldName] = value;
      }
    }

    // Fetch entries
    const result = await getEntries(contentType, {
      limit,
      skip,
      order,
      search,
      filters,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      {
        message: getErrorMessage(error, 'Failed to fetch entries'),
        error: getErrorMessage(error, 'Unknown error'),
      },
      { status: 500 }
    );
  }
}

/**
 * POST handler - Create a new entry
 * 
 * Request body: FormData with field values and optional image
 * - All fields matching your content type
 * - image: File (optional)
 * - imageFieldName: string (optional, default: 'image')
 * 
 * Example FormData:
 * - studentId: "STU001"
 * - name: "John Doe"
 * - course: "Computer Science"
 * - image: File
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ contentType: string }> }
) {
  try {
    const { contentType } = await context.params;
    const formData = await request.formData();

    // Extract image if present
    const image = formData.get('image') as File | null;
    const imageFieldName = (formData.get('imageFieldName') as string) || 'image';

    // Remove image and imageFieldName from formData to get regular fields
    formData.delete('image');
    formData.delete('imageFieldName');

    // Build fields object
    const fields: Record<string, any> = {};
    for (const [key, value] of formData.entries()) {
      // Keep all values as strings (FormData values are always strings)
      // This preserves the correct types for Contentful
      fields[key] = value.toString();
    }

    // Create the entry
    const newEntry = await createEntry({
      contentTypeId: contentType,
      fields,
      image: image || undefined,
      imageFieldName,
    });

    return NextResponse.json(
      {
        message: 'Entry created successfully',
        entry: newEntry,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      {
        message: getErrorMessage(error, 'Failed to create entry'),
        error: getErrorMessage(error, 'Unknown error'),
      },
      { status: 500 }
    );
  }
}

