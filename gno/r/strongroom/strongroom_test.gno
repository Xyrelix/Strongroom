package strongroom

import (
	"chain"
	"chain/banker"
	"strings"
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
)

func ugnot(a address) int64 { return banker.NewReadonlyBanker().GetCoin(a, "ugnot") }

func TestTransferEndToEnd(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(alice))
	id := CreateSafe(cross(cur), "Tavern Treasury", alice.String()+", "+bob.String()+","+carol.String(), 2, 60)
	safeAddr := SafeAddress(id)
	uassert.True(t, safeAddr.IsValid())

	// Deposit is a plain bank send to the safe's own address.
	testing.IssueCoins(safeAddr, chain.Coins{chain.NewCoin("ugnot", 5_000_000)})
	uassert.Equal(t, int64(5_000_000), Balance(id))

	testing.SetRealm(testing.NewUserRealm(alice))
	pid := ProposeTransfer(cross(cur), id, dave, 2_000_000, "pay the brewer")

	// Not enough approvals yet.
	urequire.AbortsContains(t, cur, "not enough approvals", func() { Execute(cross(cur), id, pid) })

	testing.SetRealm(testing.NewUserRealm(bob))
	Approve(cross(cur), id, pid)
	urequire.AbortsContains(t, cur, "timelock", func() { Execute(cross(cur), id, pid) })

	testing.SkipHeights(60 / 5)                 // 5s blocks
	testing.SetRealm(testing.NewUserRealm(bob)) // SkipHeights resets the context
	Execute(cross(cur), id, pid)
	uassert.Equal(t, int64(2_000_000), ugnot(dave))
	uassert.Equal(t, int64(3_000_000), Balance(id))

	// Render and JSON views reflect it.
	uassert.True(t, strings.Contains(Render("safe/1"), "executed"))
	uassert.True(t, strings.Contains(SafeJSON(id, 0), `"status":"executed"`))
	uassert.True(t, strings.Contains(SafesOf(bob), "Tavern Treasury"))
}

func TestNonOwnersBlocked(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(alice))
	id := CreateSafe(cross(cur), "Locked", alice.String()+","+bob.String(), 2, 0)
	testing.SetRealm(testing.NewUserRealm(dave))
	urequire.AbortsContains(t, cur, "not an owner", func() { ProposeTransfer(cross(cur), id, dave, 1, "") })
}

func TestInsufficientBalance(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(alice))
	id := CreateSafe(cross(cur), "Empty", alice.String(), 1, 0)
	testing.SetRealm(testing.NewUserRealm(alice))
	pid := ProposeTransfer(cross(cur), id, dave, 10, "")
	urequire.AbortsContains(t, cur, "below", func() { Execute(cross(cur), id, pid) })
}

func TestConsumeRequiresTargetRealm(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(alice))
	id := CreateSafe(cross(cur), "Gov", alice.String(), 1, 0)
	testing.SetRealm(testing.NewUserRealm(alice))
	pid := ProposeAction(cross(cur), id, "gno.land/r/demo/taproom", "set-price", "7", "")

	// A user cannot redeem an action proposal.
	urequire.AbortsContains(t, cur, "target realm", func() { Consume(cross(cur), id, pid, "set-price") })

	// Another realm cannot redeem it either.
	testing.SetRealm(testing.NewCodeRealm("gno.land/r/demo/evil"))
	urequire.AbortsContains(t, cur, "different target", func() { Consume(cross(cur), id, pid, "set-price") })

	testing.SetRealm(testing.NewCodeRealm("gno.land/r/demo/taproom"))
	uassert.Equal(t, "7", Consume(cross(cur), id, pid, "set-price"))
}

func TestCreateSafeValidates(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(alice))
	urequire.AbortsContains(t, cur, "threshold", func() { CreateSafe(cross(cur), "x", alice.String(), 2, 0) })
	urequire.AbortsContains(t, cur, "name", func() { CreateSafe(cross(cur), " ", alice.String(), 1, 0) })
	urequire.AbortsContains(t, cur, "invalid owner", func() { CreateSafe(cross(cur), "x", "notanaddress", 1, 0) })
}
