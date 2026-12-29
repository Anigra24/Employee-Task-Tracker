export type UserRole = 'ADMIN' | 'USER';
export type ActiveFlag = 'Y' | 'N';
export type ProjectStatus = 'ACTIVE' | 'COMPLETED' | 'ON_HOLD';
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';

export interface Pagination {
  totalRecords: number;
  currentPage: number;
  pageSize: number;
  totalPages: number;
}

export interface ApiErrorField {
  field: string;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  code: string;
  message: string;
  errors?: ApiErrorField[];
  fields?: string[];
  activeTaskCount?: number;
}

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: true;
  message: string;
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  refreshExpiresAt: string;
  user: AuthUser;
}

export interface RefreshResponse {
  success: true;
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: AuthUser;
}

export interface MeResponse {
  success: true;
  user: AuthUser;
}

export interface MessageResponse {
  success: true;
  message: string;
}

export interface Employee {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  isActive: ActiveFlag;
  createdAt: string;
  updatedAt: string;
}

export interface EmployeeListResponse {
  success: true;
  employees: Employee[];
  pagination: Pagination;
}

export interface CreateEmployeeRequest {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface EmployeeResponse {
  success: true;
  message: string;
  employee: Employee;
}

export interface DeleteEmployeeResponse {
  success: true;
  message: string;
  deletedEmployeeId: number;
}

export interface ManagerSummary {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface Project {
  id: number;
  name: string;
  description: string | null;
  status: ProjectStatus;
  managerId: number | null;
  manager: ManagerSummary | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectTaskSummary {
  total: number;
  active: number;
  completed: number;
}

export interface ProjectListResponse {
  success: true;
  projects: Project[];
  pagination: Pagination;
}

export interface ProjectDetailResponse {
  success: true;
  project: Project;
  taskSummary: ProjectTaskSummary;
}

export interface ProjectMutationResponse {
  success: true;
  message: string;
  project: Project;
}

export interface CreateProjectRequest {
  name: string;
  description?: string | null;
  status?: ProjectStatus;
  managerId?: number | null;
}

export interface UpdateProjectRequest {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
  managerId?: number | null;
}

export interface DeleteProjectResponse {
  success: true;
  message: string;
  deletedProjectId: number;
  note?: string;
}

export interface TaskAssignee {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface TaskProjectRef {
  id: number;
  name: string;
  status: ProjectStatus;
}

export interface TaskItem {
  id: number;
  title: string;
  description: string | null;
  status: TaskStatus;
  dueDate: string | null;
  employeeId: number | null;
  projectId: number | null;
  assignee: TaskAssignee | null;
  project: TaskProjectRef | null;
  createdAt: string;
  updatedAt: string;
}

export interface TaskListResponse {
  success: true;
  tasks: TaskItem[];
  pagination: Pagination;
}

export interface TaskDetailResponse {
  success: true;
  task: TaskItem;
}

export interface TaskMutationResponse {
  success: true;
  message: string;
  task: TaskItem;
}

export interface CreateTaskRequest {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  dueDate?: string | null;
  employeeId: number;
  projectId: number;
}

export interface UpdateTaskRequest {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  dueDate?: string | null;
  employeeId?: number;
  projectId?: number;
}

export interface DeleteTaskResponse {
  success: true;
  message: string;
  deletedTaskId: number;
  note?: string;
}

export interface TaskComment {
  id: number;
  taskId: number;
  employeeId: number | null;
  commenterName: string;
  commentText: string;
  createdAt: string;
}

export interface CommentListResponse {
  success: true;
  comments: TaskComment[];
  pagination: Pagination;
}

export interface CreateCommentResponse {
  success: true;
  message: string;
  comment: TaskComment;
}

export interface AdminDashboardData {
  role: 'ADMIN';
  summary: {
    tasks: {
      total: number;
      todo: number;
      inProgress: number;
      done: number;
      unassigned: number;
      withoutProject: number;
    };
    employees: {
      total: number;
      active: number;
      inactive: number;
    };
    projects: {
      total: number;
      active: number;
    };
  };
  employeeTaskSummary: Array<{
    id: number;
    name: string;
    email: string;
    role: UserRole;
    isActive: ActiveFlag;
    taskCount: number;
  }>;
  projectTaskSummary: Array<{
    id: number;
    name: string;
    status: ProjectStatus;
    taskCount: number;
  }>;
}

export interface UserDashboardData {
  role: 'USER';
  summary: {
    tasks: {
      total: number;
      todo: number;
      inProgress: number;
      done: number;
    };
  };
}

export interface DashboardResponse {
  success: true;
  dashboard: AdminDashboardData | UserDashboardData;
}
