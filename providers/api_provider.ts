import { HttpContext } from '@adonisjs/core/http'
import { BaseSerializer } from '@adonisjs/core/transformers'

/**
 * Lucid `getMeta()` payload. Adonis types this as `LucidPaginatorMetaData`;
 * `pageName` was added in Lucid 22.5 and is optional on older paginators.
 */
type LucidPaginationMeta = {
  total: number
  perPage: number
  currentPage: number
  lastPage: number
  firstPage: number
  pageName?: string
  firstPageUrl: string
  lastPageUrl: string
  nextPageUrl: string | null
  previousPageUrl: string | null
}

/**
 * Storefront catalog lists page with opaque cursors instead of page
 * numbers (see StorefrontCatalogTokenService).
 */
export type CursorPaginatorMetaKeys = { total: number; nextCursor: string | null }

function isCursorPaginatorMetaData(metaData: unknown): metaData is CursorPaginatorMetaKeys {
  if (typeof metaData !== 'object' || metaData === null) return false
  const { total, nextCursor } = metaData as Record<string, unknown>
  return typeof total === 'number' && (nextCursor === null || typeof nextCursor === 'string')
}

/**
 * Custom serializer for API responses that ensures consistent JSON structure
 * across all API endpoints. Wraps response data in a 'data' property and handles
 * pagination metadata for Lucid ORM query results and cursor-paginated lists.
 */
class ApiSerializer extends BaseSerializer<{
  Wrap: 'data'
  PaginationMetaData: LucidPaginationMeta | CursorPaginatorMetaKeys
}> {
  /**
   * Wraps all serialized data under this key in the response object.
   * Example: { data: [...] } instead of returning raw arrays/objects
   */
  wrap: 'data' = 'data'

  /**
   * Validates and defines pagination metadata structure for paginated responses.
   * Accepts Lucid's paginator metadata or the cursor shape used by the
   * storefront catalog.
   *
   * @throws Error if metadata matches neither structure
   */
  definePaginationMetaData(metaData: unknown): LucidPaginationMeta | CursorPaginatorMetaKeys {
    if (this.isLucidPaginatorMetaData(metaData) || isCursorPaginatorMetaData(metaData)) {
      return metaData
    }
    throw new Error(
      'Invalid pagination metadata. Expected Lucid pagination keys or { total, nextCursor }'
    )
  }
}

/**
 * Single instance of ApiSerializer used across the application
 */
const serializer = new ApiSerializer()
const serialize = Object.assign(
  function (this: HttpContext, ...[data, resolver]: Parameters<ApiSerializer['serialize']>) {
    return serializer.serialize(data, resolver ?? this.containerResolver)
  },
  {
    withoutWrapping(
      this: HttpContext,
      ...[data, resolver]: Parameters<ApiSerializer['serializeWithoutWrapping']>
    ) {
      return serializer.serializeWithoutWrapping(data, resolver ?? this.containerResolver)
    },
  }
) as ApiSerializer['serialize'] & { withoutWrapping: ApiSerializer['serializeWithoutWrapping'] }

/**
 * Adds the serialize method to all HttpContext instances.
 * Usage in controllers: return ctx.serialize(data)
 * This ensures all API responses follow the same structure with data wrapping.
 */
HttpContext.instanceProperty('serialize', serialize)

/**
 * Module augmentation to add the serialize method to HttpContext.
 * This allows controllers to use ctx.serialize() for consistent API responses.
 */
declare module '@adonisjs/core/http' {
  export interface HttpContext {
    serialize: typeof serialize
  }
}
