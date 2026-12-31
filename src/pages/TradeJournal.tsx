import { ToolGate } from '@/components/boardroom/BoardroomPage'
import { TradeJournalTool } from '@/components/boardroom/TradeJournalTool'

export default function TradeJournal() {
  // Members whose access ended can still read and download the trades they saved.
  return <ToolGate tool="trade_journal" fallback={noAccess => <TradeJournalTool readOnly noAccess={noAccess} />}><TradeJournalTool /></ToolGate>
}
