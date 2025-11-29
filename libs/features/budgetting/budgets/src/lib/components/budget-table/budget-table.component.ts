import {
  Component,
  ChangeDetectionStrategy,
  input,
  signal,
  effect,
  ViewChild,
  AfterViewInit,
} from '@angular/core';
// import { MatTable, MatTableDataSource } from '@angular/material/table';
import { MatPaginator } from '@angular/material/paginator';
import { MatDialog } from '@angular/material/dialog';
import { MatSort } from '@angular/material/sort';
import { Router } from '@angular/router';

import { Budget, BudgetRecord } from '@app/model/finance/planning/budgets';

import { ShareBudgetModalComponent } from '../share-budget-modal/share-budget-modal.component';
import { CreateBudgetModalComponent } from '../create-budget-modal/create-budget-modal.component';
import { ChildBudgetsModalComponent } from '../../modals/child-budgets-modal/child-budgets-modal.component';

@Component({
  selector: 'app-budget-table',
  templateUrl: './budget-table.component.html',
  styleUrls: ['./budget-table.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class BudgetTableComponent implements AfterViewInit {
  /** Signal-based input replacing @Input() Observable */
  budgetsData = input<{ overview: BudgetRecord[]; budgets: Budget[] }>({
    overview: [],
    budgets: [],
  });

  /** Optional input for controlling promote button */
  canPromote = input(false);

  /** Local state for managing paginator and data source */
  dataSource = new MatTableDataSource<Budget>();

  displayedColumns: string[] = [
    'name',
    'status',
    'startYear',
    'duration',
    'actions',
  ];

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild('sort', { static: true }) sort!: MatSort;

  overviewBudgets = signal<BudgetRecord[]>([]);

  constructor(private _router$$: Router, private _dialog: MatDialog) {
    // Effect to sync data from input signal to data source
    effect(() => {
      const data = this.budgetsData();
      if (data && data.budgets) {
        this.overviewBudgets.set(data.overview);
        this.dataSource.data = data.budgets;
      }
    });
  }

  /**
   * Checks whether the user has access to a certain feature.
   *
   * @TODO @IanOdhiambo9 - Please put proper access control architecture in place.
   */
  access(requested: 'view' | 'clone' | 'edit'): boolean {
    switch (requested) {
      case 'view':
      case 'clone':
        return true; //budget.access.owner || budget.access.view || budget.access.edit;
      case 'edit':
        return true; // (budget.access.owner || budget.access.edit) && budget.status !== BudgetStatus.InUse && budget.status !== BudgetStatus.InUse;
    }
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  filterAccountRecords(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();

    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  /** Open share screen to configure budget access. */
  openShareBudgetDialog(parent: Budget | false): void {
    this._dialog.open(ShareBudgetModalComponent, {
      panelClass: 'no-pad-dialog',
      width: '600px',
      data: parent != null ? parent : false,
    });
  }

  /** Open clone screen to clone and reconfigure budget. */
  openCloneBudgetDialog(parent: Budget | false): void {
    this._dialog.open(CreateBudgetModalComponent, {
      height: 'fit-content',
      width: '600px',
      data: parent != null ? parent : false,
    });
  }

  openChildBudgetDialog(parent: Budget): void {
    const budgetRecord = this.overviewBudgets().find(
      (budget) => budget.budget.id === parent.id
    );
    const children = budgetRecord?.children?.map((child) => child.budget) ?? [];

    this._dialog.open(ChildBudgetsModalComponent, {
      height: 'fit-content',
      minWidth: '600px',
      data: { parent: parent, budgets: children },
    });
  }

  goToDetail(budgetId: string, action: string) {
    this._router$$
      .navigate(['budgets', budgetId, action])
      .then(() => this._dialog.closeAll());
  }

  deleteBudget(_budget: Budget): void {
    // TODO: Implement budget deletion logic
  }

  translateStatus(status: number) {
    switch (status) {
      case 1:
        return 'BUDGET.STATUS.ACTIVE';
      case 0:
        return 'BUDGET.STATUS.DESIGN';
      case 9:
        return 'BUDGET.STATUS.NO-USE';
      case -1:
        return 'BUDGET.STATUS.DELETED';
      default:
        return '';
    }
  }
}
