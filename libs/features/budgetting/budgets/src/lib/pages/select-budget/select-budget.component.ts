import {
  Component,
  ChangeDetectionStrategy,
  effect,
  signal,
  computed,
} from '@angular/core';
import { MatDialog } from '@angular/material/dialog';

import { cloneDeep as ___cloneDeep, flatMap as __flatMap } from 'lodash';
import { toSignal } from '@angular/core/rxjs-interop';

import { Logger } from '@iote/bricks-angular';

import {
  Budget,
  BudgetRecord,
  BudgetStatus,
  OrgBudgetsOverview,
} from '@app/model/finance/planning/budgets';

import {
  BudgetsStore,
  OrgBudgetsStore,
} from '@app/state/finance/budgetting/budgets';

import { CreateBudgetModalComponent } from '../../components/create-budget-modal/create-budget-modal.component';

@Component({
  selector: 'app-select-budget',
  templateUrl: './select-budget.component.html',
  styleUrls: [
    './select-budget.component.scss',
    '../../components/budget-view-styles.scss',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
/** List of all active budgets on the system. */
export class SelectBudgetPageComponent {
  /** Signals for managing state */
  private readonly overview$ = this._orgBudgets$$.get();
  private readonly sharedBudgets$ = this._budgets$$.get();
  private readonly budgetsFromStore$ = this._budgets$$.get();

  /** Signal-based state */
  readonly overview = toSignal(this.overview$, { initialValue: null as any });
  readonly sharedBudgets = toSignal(this.sharedBudgets$, { initialValue: [] });
  readonly budgetsFromStore = toSignal(this.budgetsFromStore$, {
    initialValue: [],
  });

  /** Computed signal for all budgets with transformed data */
  readonly allBudgets = computed(() => {
    const overview = this.overview();
    const budgets = this.budgetsFromStore();

    if (!overview || !budgets) {
      return { overview: [], budgets: [] };
    }

    const flatOverview = __flatMap(overview);
    const flatBudgets = __flatMap(budgets);

    const transformedBudgets = flatBudgets.map((budget: any) => ({
      ...budget,
      endYear: budget.startYear + budget.duration - 1,
    }));

    return {
      overview: flatOverview,
      budgets: transformedBudgets,
    };
  });

  readonly showFilter = signal(false);

  constructor(
    private _orgBudgets$$: OrgBudgetsStore,
    private _budgets$$: BudgetsStore,
    private _dialog: MatDialog,
    private _logger: Logger
  ) {}

  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    // this.dataSource.filter = filterValue.trim().toLowerCase();
  }

  fieldsFilter(value: (Invoice) => boolean) {
    // this.filter$$.next(value);
  }

  toogleFilter(value) {
    // this.showFilter = value
  }

  openDialog(parent: Budget | false): void {
    const dialog = this._dialog.open(CreateBudgetModalComponent, {
      height: 'fit-content',
      width: '600px',
      data: parent != null ? parent : false,
    });

    dialog.afterClosed().subscribe(() => {
      // Dialog after action
    });
  }

  /**
   * @TODO - Review and fix
   * Returns true if the budget can be activated */
  canPromote(record: BudgetRecord) {
    // Get's set on Budget Read from user privileges and budget status.
    return (record.budget as any).canBeActivated;
  }

  /** Activate budget -> Promote to be used in  */
  setActive(record: BudgetRecord) {
    const toSave = ___cloneDeep(record.budget);

    // Clean up budget record values.
    delete (toSave as any).canBeActivated;
    delete (toSave as any).access;

    // Set Active
    toSave.status = BudgetStatus.InUse;

    (<any>record).updating = true;
    // Fire update
    this._budgets$$.update(toSave).subscribe(() => {
      (<any>record).updating = false;
      this._logger.log(
        () =>
          `Updated Budget with id ${toSave.id}. Set as an active budget for this org.`
      );
    });
  }
}
