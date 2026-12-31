import { StockFinderTool } from '@/components/boardroom/StockFinderTool'
import { ToolGate } from '@/components/boardroom/BoardroomPage'

export default function StockFinder() {
  return <ToolGate tool="stock_finder"><StockFinderTool /></ToolGate>
}
