// ============================================
// Student Data Types
// ============================================

export interface StudentData {
  entryId: string; // Contentful entry sys.id for operations and display
  name: string;
  course: string;
  imageId: string;
}

export interface Asset {
  sys: {
    id: string;
  };
  fields: {
    title: string;
    file: {
      url: string;
      details: {
        image: {
          width: number;
          height: number;
        };
      };
    };
  };
}

export interface ContentfulResponse {
  items: any[];
  includes: {
    Asset: Asset[];
  };
}

// ============================================
// Contentful Base Entry Types
// ============================================

export interface BaseEntry {
  id: string;
  contentType: string;
  status: 'published' | 'draft';
  createdAt: string;
  updatedAt: string;
}

export interface StudentEntry extends BaseEntry {
  studentId: string;
  name: string;
  course: string;
  image?: {
    sys: {
      type: 'Link';
      linkType: 'Asset';
      id: string;
    };
  };
  assetId?: string;
}

export interface TeacherEntry extends BaseEntry {
  teacherId: string;
  name: string;
  department: string;
  email: string;
  image?: {
    sys: {
      type: 'Link';
      linkType: 'Asset';
      id: string;
    };
  };
  assetId?: string;
}

export interface CourseEntry extends BaseEntry {
  courseCode: string;
  courseName: string;
  description: string;
  credits: number;
  semester: string;
  instructor?: {
    sys: {
      type: 'Link';
      linkType: 'Entry';
      id: string;
    };
  };
}

export interface GenericEntry extends BaseEntry {
  [key: string]: any;
}

// ============================================
// Contentful Operation Types
// ============================================

export interface ContentfulField {
  [key: string]: any;
}

export interface QueryOptions {
  limit?: number;
  skip?: number;
  order?: string;
  search?: string;
  filters?: Record<string, any>;
}

export interface CreateEntryParams {
  contentTypeId: string;
  fields: Record<string, any>;
  locale?: string;
  image?: File;
  imageFieldName?: string;
}

export interface UpdateEntryParams {
  contentTypeId: string;
  entryId: string;
  fields: Record<string, any>;
  locale?: string;
  image?: File;
  imageFieldName?: string;
}

// ============================================
// API Response Types
// ============================================

export interface PaginatedResponse<T = GenericEntry> {
  items: T[];
  total: number;
  limit: number;
  skip: number;
}

export interface SuccessResponse<T = any> {
  message: string;
  entry?: T;
  entries?: T[];
  data?: T;
}

export interface ErrorResponse {
  message: string;
  error: string;
}

// ============================================
// Component Props Types
// ============================================

export interface StudentFormData {
  entryId?: string; // Optional for create, required for update
  name: string;
  course: string;
  imageId: string;
  imageUrl: string;
}

export interface ContentfulFormProps {
  onSuccess?: (formData: StudentFormData) => void;
  onUpdateSuccess?: (formData: StudentFormData) => void;
  onCancel?: () => void;
  editingStudent?: StudentData | null;
  currentImageUrl?: string;
}

// ============================================
// Form Field Types
// ============================================

export type FieldType =
  | 'text'
  | 'number'
  | 'boolean'
  | 'date'
  | 'datetime'
  | 'email'
  | 'url'
  | 'textarea'
  | 'richtext'
  | 'select'
  | 'multiselect'
  | 'file'
  | 'reference';

export interface FormField {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  placeholder?: string;
  options?: { label: string; value: string | number }[];
  validations?: {
    min?: number;
    max?: number;
    pattern?: string;
    message?: string;
  };
  defaultValue?: any;
}

// ============================================
// Content Type Configuration
// ============================================

export interface ContentTypeConfig {
  id: string;
  name: string;
  displayName: string;
  fields: FormField[];
  imageField?: string;
  titleField?: string;
}

export const CONTENT_TYPES: Record<string, ContentTypeConfig> = {
  student: {
    id: 'studentDetails',
    name: 'student',
    displayName: 'Student',
    titleField: 'name',
    imageField: 'image',
    fields: [
      {
        name: 'studentId',
        label: 'Student ID',
        type: 'text',
        required: true,
        placeholder: 'e.g., STU001',
      },
      {
        name: 'name',
        label: 'Name',
        type: 'text',
        required: true,
        placeholder: 'Student full name',
      },
      {
        name: 'course',
        label: 'Course',
        type: 'text',
        required: true,
        placeholder: 'e.g., Computer Science, Engineering',
      },
      {
        name: 'image',
        label: 'Image',
        type: 'file',
        required: true,
      },
    ],
  },
  teacher: {
    id: 'teacher',
    name: 'teacher',
    displayName: 'Teacher',
    titleField: 'name',
    imageField: 'image',
    fields: [
      {
        name: 'teacherId',
        label: 'Teacher ID',
        type: 'text',
        required: true,
        placeholder: 'e.g., TCH001',
      },
      {
        name: 'name',
        label: 'Name',
        type: 'text',
        required: true,
        placeholder: 'Teacher full name',
      },
      {
        name: 'department',
        label: 'Department',
        type: 'text',
        required: true,
        placeholder: 'e.g., Computer Science',
      },
      {
        name: 'email',
        label: 'Email',
        type: 'email',
        required: true,
        placeholder: 'teacher@example.com',
      },
      {
        name: 'image',
        label: 'Image',
        type: 'file',
        required: false,
      },
    ],
  },
};
