// lib/contentful.ts
import { createClient, Environment } from 'contentful-management';
import type {
  QueryOptions,
  CreateEntryParams,
  UpdateEntryParams,
} from '@/types';
import { handleContentfulError } from '@/lib/errorHandler';

const CONTENTFUL_SPACE_ID = process.env.CONTENTFUL_SPACE_ID!;
const CONTENTFUL_ENVIRONMENT = process.env.CONTENTFUL_ENVIRONMENT || 'master';
const CMA_TOKEN = process.env.CONTENTFUL_CMA_TOKEN!

// Helper function to get Contentful environment
async function getEnvironment(): Promise<Environment> {
  const client = createClient({
    accessToken: CMA_TOKEN,
  });
  const space = await client.getSpace(CONTENTFUL_SPACE_ID);
  return await space.getEnvironment(CONTENTFUL_ENVIRONMENT);
}

/**
 * Upload and publish an asset (image/file) to Contentful
 * @param file - The file to upload
 * @param title - Asset title
 * @param description - Asset description
 * @param locale - Locale for the asset (default: 'en-US')
 * @returns The published asset
 */
async function uploadAsset(
  file: File,
  title: string,
  description: string,
  locale: string = 'en-US'
) {
  try {
    const environment = await getEnvironment();
    const arrayBuffer = await file.arrayBuffer();

    // Upload the asset
    const asset = await environment.createAssetFromFiles({
      fields: {
        title: {
          [locale]: title,
        },
        description: {
          [locale]: description,
        },
        file: {
          [locale]: {
            contentType: file.type,
            fileName: file.name,
            file: arrayBuffer,
          },
        },
      },
    });

    // Process and publish the asset
    const processedAsset = await asset.processForAllLocales();
    const publishedAsset = await processedAsset.publish();

    return publishedAsset;
  } catch (error: any) {
    console.error('Error uploading asset:', error);
    throw new Error(`Failed to upload asset: ${error.message}`);
  }
}

/**
 * Convert fields object to Contentful format with locale
 * @param fields - Object with field values
 * @param locale - Locale for the fields
 * @returns Formatted fields object
 */
function formatFieldsForContentful(
  fields: Record<string, any>,
  locale: string = 'en-US'
): Record<string, any> {
  const formattedFields: Record<string, any> = {};

  for (const [key, value] of Object.entries(fields)) {
    formattedFields[key] = {
      [locale]: value,
    };
  }

  return formattedFields;
}

/**
 * Generic function to create an entry in Contentful
 * @param params - Parameters for creating the entry
 * @returns The created entry with all field values
 */
export async function createEntry(params: CreateEntryParams) {
  try {
    const {
      contentTypeId,
      fields,
      locale = 'en-US',
      image,
      imageFieldName = 'image',
    } = params;

    const environment = await getEnvironment();
    let publishedAsset = null;

    // Upload image if provided
    if (image) {
      const assetTitle = `${fields.name || 'Asset'} - ${imageFieldName}`;
      const assetDescription = `Asset for ${contentTypeId}`;
      publishedAsset = await uploadAsset(image, assetTitle, assetDescription, locale);
    }

    // Format fields for Contentful
    const formattedFields = formatFieldsForContentful(fields, locale);

    // Add image reference if asset was uploaded
    if (publishedAsset && imageFieldName) {
      formattedFields[imageFieldName] = {
        [locale]: {
          sys: {
            type: 'Link',
            linkType: 'Asset',
            id: publishedAsset.sys.id,
          },
        },
      };
    }

    // Create the entry
    const entry = await environment.createEntry(contentTypeId, {
      fields: formattedFields,
    });

    // Publish the entry
    const publishedEntry = await entry.publish();

    // Extract field values
    const result: Record<string, any> = {
      id: publishedEntry.sys.id,
      contentType: contentTypeId,
      status: 'published',
      createdAt: publishedEntry.sys.createdAt,
      updatedAt: publishedEntry.sys.updatedAt,
    };

    // Add all field values to result
    for (const [key, value] of Object.entries(publishedEntry.fields)) {
      result[key] = value[locale];
    }

    if (publishedAsset) {
      result.assetId = publishedAsset.sys.id;
      // Add the image URL for immediate display
      if (publishedAsset.fields.file?.[locale]?.url) {
        result.imageUrl = `https:${publishedAsset.fields.file[locale].url}`;
      }
    }

    return result;
  } catch (error: any) {
    console.error('Error creating entry in Contentful:', error);
    handleContentfulError(error, params.contentTypeId);
  }
}

/**
 * Get a single entry by ID
 * @param contentTypeId - The content type ID
 * @param entryId - The entry ID
 * @param locale - Locale for the entry (default: 'en-US')
 * @returns The entry with all field values
 */
export async function getEntry(
  contentTypeId: string,
  entryId: string,
  locale: string = 'en-US'
) {
  try {
    const environment = await getEnvironment();
    const entry = await environment.getEntry(entryId);

    // Extract field values
    const result: Record<string, any> = {
      id: entry.sys.id,
      contentType: entry.sys.contentType.sys.id,
      status: entry.sys.publishedVersion ? 'published' : 'draft',
      createdAt: entry.sys.createdAt,
      updatedAt: entry.sys.updatedAt,
    };

    // Add all field values to result
    for (const [key, value] of Object.entries(entry.fields)) {
      result[key] = value[locale];
    }

    return result;
  } catch (error: any) {
    console.error('Error fetching entry:', error);
    handleContentfulError(error, contentTypeId);
  }
}

/**
 * Get multiple entries with pagination, sorting, filtering, and search
 * @param contentTypeId - The content type ID
 * @param options - Query options for pagination, sorting, filtering
 * @param locale - Locale for the entries (default: 'en-US')
 * @returns Array of entries with total count
 */
export async function getEntries(
  contentTypeId: string,
  options: QueryOptions = {},
  locale: string = 'en-US'
) {
  try {
    const environment = await getEnvironment();
    const {
      limit = 100,
      skip = 0,
      order,
      search,
      filters = {},
    } = options;

    // Build query parameters
    const query: any = {
      content_type: contentTypeId,
      limit,
      skip,
      locale,
    };

    // Add sorting
    if (order) {
      query.order = order;
    }

    // Add search query
    if (search) {
      query.query = search;
    }

    // Add filters
    for (const [key, value] of Object.entries(filters)) {
      query[`fields.${key}`] = value;
    }

    const entries = await environment.getEntries(query);

    // Format entries
    const items = entries.items.map((entry) => {
      const result: Record<string, any> = {
        id: entry.sys.id,
        contentType: entry.sys.contentType.sys.id,
        status: entry.sys.publishedVersion ? 'published' : 'draft',
        createdAt: entry.sys.createdAt,
        updatedAt: entry.sys.updatedAt,
      };

      for (const [key, value] of Object.entries(entry.fields)) {
        result[key] = value[locale];
      }

      return result;
    });

    return {
      items,
      total: entries.total,
      limit: entries.limit,
      skip: entries.skip,
    };
  } catch (error: any) {
    console.error('Error fetching entries:', error);
    handleContentfulError(error, contentTypeId);
  }
}

/**
 * Update an existing entry in Contentful
 * @param params - Parameters for updating the entry
 * @returns The updated entry with all field values
 */
export async function updateEntry(params: UpdateEntryParams) {
  try {
    const {
      contentTypeId,
      entryId,
      fields,
      locale = 'en-US',
      image,
      imageFieldName = 'image',
    } = params;

    const environment = await getEnvironment();
    const entry = await environment.getEntry(entryId);

    let publishedAsset = null;

    // Upload new image if provided
    if (image) {
      const assetTitle = `${fields.name || 'Asset'} - ${imageFieldName}`;
      const assetDescription = `Asset for ${contentTypeId}`;
      publishedAsset = await uploadAsset(image, assetTitle, assetDescription, locale);
    }

    // Update fields
    for (const [key, value] of Object.entries(fields)) {
      entry.fields[key] = {
        [locale]: value,
      };
    }

    // Update image reference if new asset was uploaded
    if (publishedAsset && imageFieldName) {
      entry.fields[imageFieldName] = {
        [locale]: {
          sys: {
            type: 'Link',
            linkType: 'Asset',
            id: publishedAsset.sys.id,
          },
        },
      };
    }

    // Update and publish the entry
    const updatedEntry = await entry.update();
    const publishedEntry = await updatedEntry.publish();

    // Extract field values
    const result: Record<string, any> = {
      id: publishedEntry.sys.id,
      contentType: contentTypeId,
      status: 'published',
      createdAt: publishedEntry.sys.createdAt,
      updatedAt: publishedEntry.sys.updatedAt,
    };

    for (const [key, value] of Object.entries(publishedEntry.fields)) {
      result[key] = value[locale];
    }

    if (publishedAsset) {
      result.assetId = publishedAsset.sys.id;
      // Add the image URL for immediate display
      if (publishedAsset.fields.file?.[locale]?.url) {
        result.imageUrl = `https:${publishedAsset.fields.file[locale].url}`;
      }
    }

    return result;
  } catch (error: any) {
    console.error('Error updating entry:', error);
    handleContentfulError(error, params.contentTypeId);
  }
}

/**
 * Delete an entry from Contentful
 * @param entryId - The ID of the entry to delete
 * @returns Success message
 */
export async function deleteEntry(entryId: string) {
  try {
    const environment = await getEnvironment();
    const entry = await environment.getEntry(entryId);

    // Unpublish before deleting if published
    if (entry.isPublished()) {
      await entry.unpublish();
    }

    await entry.delete();

    return {
      id: entryId,
      message: 'Entry deleted successfully',
    };
  } catch (error: any) {
    console.error('Error deleting entry:', error);
    throw new Error(`Failed to delete entry: ${error.message}`);
  }
}
