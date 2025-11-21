// app/api/contentful/[contentType]/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getEntry, updateEntry, deleteEntry } from '@/lib/contentful';
import { getErrorMessage } from '@/lib/errorHandler';

/**
 * GET handler - Fetch a single entry by ID
 * 
 * Example: /api/contentful/student/abc123
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ contentType: string; id: string }> }
) {
  try {
    const { contentType, id } = await context.params;

    const entry = await getEntry(contentType, id);

    return NextResponse.json(entry, { status: 200 });
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      {
        message: getErrorMessage(error, 'Failed to fetch entry'),
        error: getErrorMessage(error, 'Unknown error'),
      },
      { status: 500 }
    );
  }
}

/**
 * PUT handler - Update an existing entry
 * 
 * Request body: FormData with field values to update and optional new image
 * - Fields to update
 * - image: File (optional, will replace existing image)
 * - imageFieldName: string (optional, default: 'image')
 * 
 * Example FormData:
 * - name: "Jane Doe"
 * - course: "Data Science"
 * - image: File (optional)
 */
export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ contentType: string; id: string }> }
) {
  try {
    const { contentType, id } = await context.params;
    const formData = await request.formData();

    // Extract image if present
    const image = formData.get('image') as File | null;
    const imageFieldName = (formData.get('imageFieldName') as string) || 'image';

    // Remove image and imageFieldName from formData
    formData.delete('image');
    formData.delete('imageFieldName');

    // Build fields object
    const fields: Record<string, any> = {};
    for (const [key, value] of formData.entries()) {
      // Keep all values as strings (FormData values are always strings)
      // This preserves the correct types for Contentful
      fields[key] = value.toString();
    }

    // Update the entry
    const updatedEntry = await updateEntry({
      contentTypeId: contentType,
      entryId: id,
      fields,
      image: image || undefined,
      imageFieldName,
    });

    return NextResponse.json(
      {
        message: 'Entry updated successfully',
        entry: updatedEntry,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      {
        message: getErrorMessage(error, 'Failed to update entry'),
        error: getErrorMessage(error, 'Unknown error'),
      },
      { status: 500 }
    );
  }
}

/**
 * DELETE handler - Delete an entry
 * 
 * Example: DELETE /api/contentful/student/abc123
 */
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ contentType: string; id: string }> }
) {
  try {
    const { id } = await context.params;

    const result = await deleteEntry(id);

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      {
        message: getErrorMessage(error, 'Failed to delete entry'),
        error: getErrorMessage(error, 'Unknown error'),
      },
      { status: 500 }
    );
  }
}

