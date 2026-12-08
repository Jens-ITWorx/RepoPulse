// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { DashboardView } from './DashboardView'
import { testRepository } from '../test-fixtures'

afterEach(() => cleanup())

describe('DashboardView', () => {
  it('keeps unscored repositories out of the release-warning count', () => {
    const repository = testRepository('gitea:4', 'Jens/New', { state: 'never_scanned', last_scan_at: null, last_scan_health: null, last_scan_id: null })
    const onExploreReadiness = vi.fn()
    render(<DashboardView repositories={[repository]} pinnedIds={[]} onOpenRepository={vi.fn()} onExploreReadiness={onExploreReadiness} onOpenExplorer={vi.fn()} onOpenSettings={vi.fn()} />)
    fireEvent.click(screen.getByLabelText('Open 1 unassessed repositories in Explorer', { selector: 'button' }))
    expect(onExploreReadiness).toHaveBeenCalledWith('unassessed')
    expect(screen.getByLabelText('Open 0 warnings repositories in Explorer', { selector: 'button' })).toBeTruthy()
  })

  it('aggregates repository readiness and carries intelligence interactions into navigation', () => {
    const blocked = testRepository('gitea:10', 'Jens/Blocked', { last_scan_health: 58, last_scan_readiness: 'BLOCKED', last_scan_added_findings: 2, last_scan_priority: 800, last_scan_primary_signal: { code: 'dependency.no-lockfile', category: 'Dependencies', severity: 'blocker', message: 'No lockfile was retained for the declared dependencies.', count: 1, guidance: { remediation_class: 'dependency reproducibility', confidence: 'high', why: 'The workspace has no retained package-manager lockfile.', recommended_action: 'Commit the package-manager lockfile for a repeatable build.', priority: 800, priority_rationale: 'Blocker signal.' } } })
    const ready = testRepository('gitea:11', 'Jens/Ready', { last_scan_health: 96, last_scan_readiness: 'READY' })
    const warning = testRepository('gitea:12', 'Jens/Warning', { last_scan_health: 85, last_scan_readiness: 'READY WITH WARNINGS' })
    const onOpenRepository = vi.fn()
    const onExploreReadiness = vi.fn()

    render(<DashboardView repositories={[blocked, ready, warning]} pinnedIds={[ready.id]} onOpenRepository={onOpenRepository} onExploreReadiness={onExploreReadiness} onOpenExplorer={vi.fn()} onOpenSettings={vi.fn()} />)

    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeTruthy()
    expect(screen.queryByText(/portfolio signal/i)).toBeNull()
    expect(screen.getByText('Why attention is needed')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Remediation Center' })).toBeTruthy()
    expect(screen.getAllByText('No lockfile was retained for the declared dependencies.')).toHaveLength(2)
    expect(screen.getAllByText('Commit the package-manager lockfile for a repeatable build.')).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: 'Open 1 blocked repositories in Explorer' }))
    expect(onExploreReadiness).toHaveBeenCalledWith('blocked')

    fireEvent.click(screen.getByRole('button', { name: /Open Jens\/Blocked/ }))
    expect(onOpenRepository).toHaveBeenCalledWith(blocked)
  })
})
