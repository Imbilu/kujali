import { HandlerTools } from '../../../../../../util/iote/cqrs/src';
import {
  FunctionContext,
  FunctionHandler,
} from '../../../../../../util/ngfi/functions/src';
import { AddNoteToBudgetCommand } from './add-note.command';
import { AddNoteToBudgetResult } from './add-note.result';

interface ICommandHandler<TCommand, TResult = void> {
  execute(
    command: TCommand,
    context: FunctionContext,
    tools: HandlerTools
  ): Promise<TResult>;
}

export class AddNoteToBudgetHandler
  extends FunctionHandler<AddNoteToBudgetCommand, AddNoteToBudgetResult>
  implements ICommandHandler<AddNoteToBudgetCommand, AddNoteToBudgetResult>
{
  async execute(
    command: AddNoteToBudgetCommand,
    context: FunctionContext,
    tools: HandlerTools
  ): Promise<AddNoteToBudgetResult> {
    if (!command.budgetId) {
      throw new Error('Validation Failed: Budget ID is required.');
    }

    if (!command.noteContent || command.noteContent.trim().length === 0) {
      throw new Error('Validation Failed: Note content cannot be empty.');
    }

    const repository = tools.getRepository('budget-notes');

    try {
      const created = await repository.addNote({
        budgetId: command.budgetId,
        content: command.noteContent,
        authorId: command.authorId,
        createdAt: command.date,
      });

      if (tools && (tools as any).Logger) {
        (tools as any).Logger.info?.('Note successfully added to budget', {
          budgetId: command.budgetId,
          noteId: created?.id,
        });
      } else {
        console.log(`Note successfully added to budget ${command.budgetId}`);
      }

      return new AddNoteToBudgetResult(true, created?.id);
    } catch (error: any) {
      if (tools && (tools as any).Logger) {
        (tools as any).Logger.error?.('Failed to save note:', error);
      } else {
        console.error('Failed to save note:', error);
      }

      return new AddNoteToBudgetResult(
        false,
        undefined,
        error?.message ?? String(error)
      );
    }
  }
}
