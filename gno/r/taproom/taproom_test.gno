package taproom

import (
	"strings"
	"testing"

	"gno.land/p/nt/testutils/v0"
	"gno.land/p/nt/uassert/v0"
	"gno.land/p/nt/urequire/v0"
	"gno.land/r/g1df4te7ttam09dr4f22jwd6zug299j0l8dfuaew/strongroom"
)

const self = "gno.land/r/g1df4te7ttam09dr4f22jwd6zug299j0l8dfuaew/taproom"

var (
	alice = testutils.TestAddress("alice")
	bob   = testutils.TestAddress("bob")
)

func TestGovernedBySafe(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(alice))
	id := strongroom.CreateSafe(cross(cur), "Taproom council", alice.String()+","+bob.String(), 2, 0)

	// Nobody but the deployer may bind.
	urequire.AbortsContains(t, cur, "only the deployer", func() { Bind(cross(cur), id) })
	deployer = alice
	testing.SetRealm(testing.NewUserRealm(alice))
	Bind(cross(cur), id)

	testing.SetRealm(testing.NewUserRealm(alice))
	pid := strongroom.ProposeAction(cross(cur), id, self, "set-price", "7", "inflation")

	// One approval of two: the taproom refuses.
	testing.SetRealm(testing.NewUserRealm(alice))
	urequire.AbortsContains(t, cur, "not enough approvals", func() { SetPrice(cross(cur), pid) })

	testing.SetRealm(testing.NewUserRealm(bob))
	strongroom.Approve(cross(cur), id, pid)

	// A proposal for one action cannot be spent on another.
	testing.SetRealm(testing.NewUserRealm(bob))
	urequire.AbortsContains(t, cur, "different target or action", func() { SetSpecial(cross(cur), pid) })

	testing.SetRealm(testing.NewUserRealm(bob))
	SetPrice(cross(cur), pid)
	uassert.Equal(t, int64(7), price)
	uassert.True(t, strings.Contains(Render(""), "7 GNOT"))

	// Single use.
	testing.SetRealm(testing.NewUserRealm(bob))
	urequire.AbortsContains(t, cur, "not pending", func() { SetPrice(cross(cur), pid) })
}
