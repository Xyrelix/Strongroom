package multisig

import (
	"testing"

	"gno.land/p/nt/testutils/v0"
	"gno.land/p/nt/uassert/v0"
	"gno.land/p/nt/urequire/v0"
)

var (
	alice = testutils.TestAddress("alice")
	bob   = testutils.TestAddress("bob")
	carol = testutils.TestAddress("carol")
	dave  = testutils.TestAddress("dave")
	eve   = testutils.TestAddress("eve")
)

const (
	hour = 3600
	T    = 1_700_000_000 // realistic unix time; 0 is reserved for "not approved"
)

func newSafe(t *testing.T) *Safe {
	s, err := New([]address{alice, bob, carol}, 2, hour)
	urequire.NoError(t, err)
	return s
}

func TestNewValidates(t *testing.T) {
	_, err := New([]address{alice, bob}, 3, 0)
	uassert.ErrorIs(t, err, ErrBadThreshold)
	_, err = New([]address{alice, alice}, 1, 0)
	uassert.ErrorIs(t, err, ErrDuplicateOwner)
	_, err = New([]address{address("nope")}, 1, 0)
	uassert.ErrorIs(t, err, ErrBadOwner)
	_, err = New(nil, 1, 0)
	uassert.ErrorIs(t, err, ErrBadThreshold)
}

func TestTransferNeedsThresholdAndTimelock(t *testing.T) {
	s := newSafe(t)
	p, err := s.ProposeTransfer(alice, dave, 100, "rent", T+1000)
	urequire.NoError(t, err)
	uassert.Equal(t, 1, s.ApprovalCount(p)) // proposer auto-approves

	_, err = s.Execute(alice, p.ID, T+1000)
	uassert.ErrorIs(t, err, ErrNotApproved)

	_, err = s.Approve(bob, p.ID, T+1010)
	urequire.NoError(t, err)
	uassert.Equal(t, int64(T+1010+hour), s.ReadyAt(p))

	_, err = s.Execute(bob, p.ID, T+1010+hour-1)
	uassert.ErrorIs(t, err, ErrTimelocked)

	_, err = s.Execute(carol, p.ID, T+1010+hour)
	urequire.NoError(t, err)
	uassert.Equal(t, "executed", p.Status.String())
	uassert.False(t, p.Fast)

	_, err = s.Execute(carol, p.ID, T+1010+hour)
	uassert.ErrorIs(t, err, ErrNotPending)
}

func TestOnlyOwnersAct(t *testing.T) {
	s := newSafe(t)
	_, err := s.ProposeTransfer(eve, eve, 1, "", T+0)
	uassert.ErrorIs(t, err, ErrNotOwner)
	p, _ := s.ProposeTransfer(alice, dave, 1, "", T+0)
	_, err = s.Approve(eve, p.ID, T+0)
	uassert.ErrorIs(t, err, ErrNotOwner)
	_, err = s.Approve(alice, p.ID, T+0)
	uassert.ErrorIs(t, err, ErrAlreadyVoted)
}

func TestRevokeResetsClock(t *testing.T) {
	s := newSafe(t)
	p, _ := s.ProposeTransfer(alice, dave, 5, "", T+0)
	s.Approve(bob, p.ID, T+10)
	s.Revoke(bob, p.ID, T+20)
	uassert.Equal(t, int64(0), s.ReadyAt(p))
	s.Approve(bob, p.ID, T+500)
	uassert.Equal(t, int64(T+500+hour), s.ReadyAt(p))
}

func TestRejectClosesWhenUnreachable(t *testing.T) {
	s := newSafe(t) // 2 of 3
	p, _ := s.ProposeTransfer(alice, dave, 5, "", T+0)
	s.Reject(bob, p.ID, T+1)
	uassert.Equal(t, "pending", p.Status.String()) // alice+carol could still pass it
	s.Reject(carol, p.ID, T+2)
	uassert.Equal(t, "rejected", p.Status.String())
}

func TestAllowanceFastTrack(t *testing.T) {
	s := newSafe(t)
	cfg, _ := s.ProposeAllowance(alice, 100, 24*hour, "petty cash", T+0)
	s.Approve(bob, cfg.ID, T+0)
	_, err := s.Execute(bob, cfg.ID, T+hour)
	urequire.NoError(t, err)
	uassert.Equal(t, int64(100), s.Remaining(T+hour))

	small, _ := s.ProposeTransfer(alice, dave, 60, "", T+2*hour)
	s.Approve(bob, small.ID, T+2*hour)
	_, err = s.Execute(bob, small.ID, T+2*hour) // no wait
	urequire.NoError(t, err)
	uassert.True(t, small.Fast)
	uassert.Equal(t, int64(40), s.Remaining(T+2*hour))

	big, _ := s.ProposeTransfer(alice, dave, 41, "", T+2*hour)
	s.Approve(bob, big.ID, T+2*hour)
	_, err = s.Execute(bob, big.ID, T+2*hour)
	uassert.ErrorIs(t, err, ErrTimelocked) // exceeds what is left

	// The allowance window rolls over.
	_, err = s.Execute(bob, big.ID, T+hour+24*hour)
	urequire.NoError(t, err)
	uassert.Equal(t, int64(100), s.Remaining(T+hour+24*hour))
}

func TestOwnerManagement(t *testing.T) {
	s := newSafe(t)
	p, _ := s.ProposeAddOwner(alice, dave, "", T+0)
	s.Approve(bob, p.ID, T+0)
	_, err := s.Execute(bob, p.ID, T+hour)
	urequire.NoError(t, err)
	uassert.True(t, s.IsOwner(dave))

	th, _ := s.ProposeThreshold(dave, 3, "", T+hour)
	s.Approve(alice, th.ID, T+hour)
	s.Execute(alice, th.ID, T+2*hour)
	uassert.Equal(t, 3, s.Threshold())

	// Removing an owner voids their pending approval.
	pending, _ := s.ProposeTransfer(carol, eve, 1, "", T+2*hour)
	s.Approve(bob, pending.ID, T+2*hour)
	s.Approve(dave, pending.ID, T+2*hour)
	rm, _ := s.ProposeRemoveOwner(alice, carol, "", T+2*hour)
	s.Approve(bob, rm.ID, T+2*hour)
	s.Approve(dave, rm.ID, T+2*hour)
	_, err = s.Execute(alice, rm.ID, T+3*hour)
	urequire.NoError(t, err)
	uassert.False(t, s.IsOwner(carol))
	_, err = s.Execute(bob, pending.ID, T+4*hour)
	uassert.ErrorIs(t, err, ErrNotApproved) // only bob+dave count now: 2 < 3
}

func TestCannotBreakThreshold(t *testing.T) {
	s, _ := New([]address{alice, bob}, 2, 0)
	p, _ := s.ProposeRemoveOwner(alice, bob, "", T+0)
	s.Approve(bob, p.ID, T+0)
	_, err := s.Execute(alice, p.ID, T+0)
	uassert.ErrorIs(t, err, ErrLastOwner)
}

func TestActionConsumedOnlyByTarget(t *testing.T) {
	s := newSafe(t)
	p, err := s.ProposeAction(alice, "gno.land/r/x/taproom", "set-price", "250", "", T+0)
	urequire.NoError(t, err)
	s.Approve(bob, p.ID, T+0)

	_, err = s.Execute(alice, p.ID, T+hour)
	uassert.ErrorIs(t, err, ErrExecutedByTarget)
	_, err = s.ConsumeAction("gno.land/r/x/taproom", p.ID, "set-price", T+hour-1)
	uassert.ErrorIs(t, err, ErrTimelocked)
	_, err = s.ConsumeAction("gno.land/r/x/evil", p.ID, "set-price", T+hour)
	uassert.ErrorIs(t, err, ErrWrongTarget)
	_, err = s.ConsumeAction("gno.land/r/x/taproom", p.ID, "drain", T+hour)
	uassert.ErrorIs(t, err, ErrWrongTarget)

	got, err := s.ConsumeAction("gno.land/r/x/taproom", p.ID, "set-price", T+hour)
	urequire.NoError(t, err)
	uassert.Equal(t, "250", got.Arg)
	_, err = s.ConsumeAction("gno.land/r/x/taproom", p.ID, "set-price", T+hour)
	uassert.ErrorIs(t, err, ErrNotPending) // single use
}

func TestCancelByProposerOnly(t *testing.T) {
	s := newSafe(t)
	p, _ := s.ProposeTransfer(alice, dave, 1, "", T+0)
	_, err := s.Cancel(bob, p.ID, T+0)
	uassert.ErrorIs(t, err, ErrNotProposer)
	_, err = s.Cancel(alice, p.ID, T+0)
	urequire.NoError(t, err)
	uassert.Equal(t, "cancelled", p.Status.String())
}
