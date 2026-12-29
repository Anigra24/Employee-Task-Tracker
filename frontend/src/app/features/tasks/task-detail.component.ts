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
  templateUrl: './task-detail.component.html',
  styleUrl: './task-detail.component.css'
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
