import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { take } from 'rxjs';
import {
  Pagination,
  TaskComment,
  TaskItem,
  TaskStatus
} from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { CommentService } from '../../core/services/comment.service';
import { extractApiError } from '../../core/services/error.util';
import { NotificationService } from '../../core/services/notification.service';
import { TaskService } from '../../core/services/task.service';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-task-detail',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    LoadingSpinnerComponent,
    StatusBadgeComponent,
    PaginationComponent
  ],
  template: `
    <a routerLink="/tasks" class="back-link">← Back to Tasks</a>

    @if (errorMessage()) {
      <div class="alert alert-error" role="alert">{{ errorMessage() }}</div>
    }

    @if (loadingTask()) {
      <div class="card">
        <app-loading-spinner label="Loading task details..." />
      </div>
    } @else {
      @if (task(); as t) {
      <div class="page-header">
        <div>
          <div style="display: flex; align-items: center; gap: 0.65rem; flex-wrap: wrap">
            <h1>{{ t.title }}</h1>
            <app-status-badge [value]="t.status" kind="task" />
          </div>
          <p class="page-subtitle">Task #{{ t.id }} · Updated {{ t.updatedAt | date:'medium' }}</p>
        </div>

        <div style="display: flex; align-items: center; gap: 0.5rem">
          <label class="form-label" for="detail-status" style="margin: 0">Status</label>
          <select
            id="detail-status"
            class="form-select"
            style="width: auto; min-width: 145px"
            [value]="t.status"
            [disabled]="updatingStatus()"
            (change)="updateStatus($event)"
          >
            <option value="TODO">TO DO</option>
            <option value="IN_PROGRESS">IN PROGRESS</option>
            <option value="DONE">DONE</option>
          </select>
        </div>
      </div>

      <div class="stats-grid">
        <div class="stat-card">
          <span class="stat-label">Assignee</span>
          <span style="font-weight: 600; font-size: 1rem">
            {{ t.assignee?.name ?? 'Unassigned' }}
          </span>
          @if (t.assignee?.email; as email) {
            <span class="stat-meta">{{ email }}</span>
          }
        </div>
        <div class="stat-card">
          <span class="stat-label">Project</span>
          @if (t.project; as proj) {
            @if (authService.isAdmin()) {
              <a [routerLink]="['/projects', proj.id]" style="font-weight: 600; font-size: 1rem">{{ proj.name }}</a>
            } @else {
              <span style="font-weight: 600; font-size: 1rem">{{ proj.name }}</span>
            }
            <span class="stat-meta"><app-status-badge [value]="proj.status" kind="project" /></span>
          } @else {
            <span style="font-weight: 600; font-size: 1rem; color: var(--text-muted)">Detached</span>
          }
        </div>
        <div class="stat-card">
          <span class="stat-label">Due Date</span>
          <span style="font-weight: 600; font-size: 1rem">{{ t.dueDate || 'Not set' }}</span>
          <span class="stat-meta">Created {{ t.createdAt | date:'mediumDate' }}</span>
        </div>
      </div>

      <section class="card" style="margin-bottom: 1.25rem">
        <div class="card-header">
          <h2>Description</h2>
        </div>
        <div class="card-body">
          <p style="color: var(--text-secondary); white-space: pre-wrap">
            {{ t.description || 'No description provided for this task.' }}
          </p>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <h2>Comments</h2>
          @if (commentPagination(); as cp) {
            <span class="cell-secondary">{{ cp.totalRecords }} total</span>
          }
        </div>

        <div class="card-body" style="display: flex; flex-direction: column; gap: 1rem">
          @if (commentsError()) {
            <div class="alert alert-error">{{ commentsError() }}</div>
          }

          @if (loadingComments()) {
            <app-loading-spinner label="Loading comments..." />
          } @else if (comments().length === 0) {
            <div class="empty-state" style="padding: 1.5rem 1rem">
              <p>No comments yet. Start the discussion below.</p>
            </div>
          } @else {
            <div style="display: flex; flex-direction: column; gap: 0.85rem">
              @for (comment of comments(); track comment.id) {
                <article
                  style="padding: 0.9rem 1rem; border: 1px solid var(--border); border-radius: var(--radius-sm); background: var(--bg-subtle)"
                >
                  <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 0.5rem; margin-bottom: 0.35rem; flex-wrap: wrap">
                    <strong style="font-size: 0.875rem">{{ comment.commenterName }}</strong>
                    <span class="cell-secondary">{{ comment.createdAt | date:'medium' }}</span>
                  </div>
                  <p style="color: var(--text-primary); white-space: pre-wrap">{{ comment.commentText }}</p>
                </article>
              }
            </div>
          }

          <form
            class="form-grid"
            [formGroup]="commentForm"
            (ngSubmit)="submitComment()"
            style="padding-top: 0.75rem; border-top: 1px solid var(--border)"
            novalidate
          >
            <div class="form-field">
              <label class="form-label" for="comment-text">Add a comment</label>
              <textarea
                id="comment-text"
                class="form-textarea"
                [class.invalid]="showCommentError()"
                formControlName="commentText"
                placeholder="Write an update or question (max 1000 characters)..."
              ></textarea>
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem">
                @if (showCommentError()) {
                  <span class="form-error">Comment must be between 1 and 1000 characters.</span>
                } @else {
                  <span class="form-hint">Posted as {{ authService.currentUser()?.name }}</span>
                }
                <span class="cell-secondary">{{ commentForm.controls.commentText.value.length }}/1000</span>
              </div>
            </div>

            <div style="display: flex; justify-content: flex-end">
              <button type="submit" class="btn btn-primary" [disabled]="postingComment()">
                {{ postingComment() ? 'Posting...' : 'Post Comment' }}
              </button>
            </div>
          </form>
        </div>

        <app-pagination [pagination]="commentPagination()" (pageChange)="loadCommentsPage($event)" />
      </section>
      }
    }
  `
})
export class TaskDetailComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly taskService = inject(TaskService);
  private readonly commentService = inject(CommentService);
  private readonly notifications = inject(NotificationService);
  readonly authService = inject(AuthService);

  private taskId = 0;
  private commentPage = 1;

  readonly task = signal<TaskItem | null>(null);
  readonly comments = signal<TaskComment[]>([]);
  readonly commentPagination = signal<Pagination | null>(null);

  readonly loadingTask = signal(false);
  readonly loadingComments = signal(false);
  readonly updatingStatus = signal(false);
  readonly postingComment = signal(false);

  readonly errorMessage = signal<string | null>(null);
  readonly commentsError = signal<string | null>(null);

  readonly commentForm = this.fb.nonNullable.group({
    commentText: ['', [Validators.required, Validators.maxLength(1000)]]
  });

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id <= 0) {
      this.errorMessage.set('Invalid task ID.');
      return;
    }

    this.taskId = id;
    this.loadTask();
    this.loadComments();
  }

  private loadTask(): void {
    this.loadingTask.set(true);
    this.errorMessage.set(null);

    this.taskService
      .getById(this.taskId)
      .pipe(take(1))
      .subscribe({
        next: response => {
          this.task.set(response.task);
          this.loadingTask.set(false);
        },
        error: error => {
          this.errorMessage.set(extractApiError(error).message);
          this.loadingTask.set(false);
        }
      });
  }

  private loadComments(): void {
    this.loadingComments.set(true);
    this.commentsError.set(null);

    this.commentService
      .list(this.taskId, this.commentPage, 20)
      .pipe(take(1))
      .subscribe({
        next: response => {
          this.comments.set(response.comments);
          this.commentPagination.set(response.pagination);
          this.loadingComments.set(false);
        },
        error: error => {
          this.commentsError.set(extractApiError(error).message);
          this.loadingComments.set(false);
        }
      });
  }

  loadCommentsPage(page: number): void {
    this.commentPage = page;
    this.loadComments();
  }

  updateStatus(event: Event): void {
    const current = this.task();
    const select = event.target as HTMLSelectElement;
    const newStatus = select.value as TaskStatus;
    if (!current || newStatus === current.status) return;

    this.updatingStatus.set(true);
    this.taskService
      .updateStatus(current.id, newStatus)
      .pipe(take(1))
      .subscribe({
        next: response => {
          this.updatingStatus.set(false);
          this.task.set(response.task);
          this.notifications.success('Task status updated.');
        },
        error: error => {
          this.updatingStatus.set(false);
          select.value = current.status;
          this.notifications.error(extractApiError(error).message);
        }
      });
  }

  showCommentError(): boolean {
    const control = this.commentForm.controls.commentText;
    return control.invalid && (control.dirty || control.touched);
  }

  submitComment(): void {
    this.commentsError.set(null);
    const trimmed = this.commentForm.controls.commentText.value.trim();

    if (!trimmed || trimmed.length > 1000) {
      this.commentForm.controls.commentText.markAsTouched();
      this.commentForm.controls.commentText.setErrors(
        !trimmed ? { required: true } : { maxlength: true }
      );
      return;
    }

    this.postingComment.set(true);
    this.commentService
      .create(this.taskId, trimmed)
      .pipe(take(1))
      .subscribe({
        next: response => {
          this.postingComment.set(false);
          this.commentForm.reset({ commentText: '' });
          this.notifications.success(response.message);
          const pagination = this.commentPagination();
          if (pagination && pagination.currentPage === pagination.totalPages) {
            this.comments.update(list => [...list, response.comment]);
            this.commentPagination.set({
              ...pagination,
              totalRecords: pagination.totalRecords + 1
            });
          } else {
            this.commentPage = pagination ? Math.max(1, Math.ceil((pagination.totalRecords + 1) / pagination.pageSize)) : 1;
            this.loadComments();
          }
        },
        error: error => {
          this.postingComment.set(false);
          this.commentsError.set(extractApiError(error).message);
        }
      });
  }
}
