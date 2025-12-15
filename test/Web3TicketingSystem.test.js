const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Web3TicketingSystem", function () {
  let contract;
  let owner;
  let organizer;
  let buyer1;
  let buyer2;
  let addrs;

  const TICKET_PRICE = ethers.parseEther("0.1");
  const MAX_RESALE_PRICE = ethers.parseEther("0.15");
  const TOTAL_TICKETS = 100;
  const EVENT_DATE = Math.floor(Date.now() / 1000) + 86400; // 1 day from now

  beforeEach(async function () {
    [owner, organizer, buyer1, buyer2, ...addrs] = await ethers.getSigners();

    const Web3TicketingSystem = await ethers.getContractFactory("Web3TicketingSystem");
    contract = await Web3TicketingSystem.deploy();
    await contract.waitForDeployment();

    // Verify organizer and buyers
    await contract.verifyUser(organizer.address);
    await contract.verifyUser(buyer1.address);
    await contract.verifyUser(buyer2.address);
  });

  describe("Deployment", function () {
    it("Should set the right owner", async function () {
      expect(await contract.owner()).to.equal(owner.address);
    });

    it("Should have correct name and symbol", async function () {
      expect(await contract.name()).to.equal("Web3Ticket");
      expect(await contract.symbol()).to.equal("W3TKT");
    });
  });

  describe("User Verification", function () {
    it("Should verify users", async function () {
      expect(await contract.verifiedUsers(organizer.address)).to.be.true;
      expect(await contract.verifiedUsers(buyer1.address)).to.be.true;
    });

    it("Should not allow non-owner to verify users", async function () {
      await expect(
        contract.connect(organizer).verifyUser(addrs[0].address)
      ).to.be.revertedWithCustomError(contract, "OwnableUnauthorizedAccount");
    });

    it("Should batch verify users", async function () {
      const users = [addrs[0].address, addrs[1].address, addrs[2].address];
      await contract.batchVerifyUsers(users);
      
      for (const user of users) {
        expect(await contract.verifiedUsers(user)).to.be.true;
      }
    });
  });

  describe("Event Creation", function () {
    it("Should create an event", async function () {
      const tx = await contract.connect(organizer).createEvent(
        TICKET_PRICE,
        TOTAL_TICKETS,
        EVENT_DATE,
        MAX_RESALE_PRICE
      );

      await expect(tx)
        .to.emit(contract, "EventCreated")
        .withArgs(0, organizer.address, TICKET_PRICE);

      const event = await contract.getEvent(0);
      expect(event.organizer).to.equal(organizer.address);
      expect(event.ticketPrice).to.equal(TICKET_PRICE);
      expect(event.totalTickets).to.equal(TOTAL_TICKETS);
      expect(event.isActive).to.be.true;
      expect(event.isCancelled).to.be.false;
    });

    it("Should not allow unverified users to create events", async function () {
      await expect(
        contract.connect(addrs[0]).createEvent(
          TICKET_PRICE,
          TOTAL_TICKETS,
          EVENT_DATE,
          MAX_RESALE_PRICE
        )
      ).to.be.revertedWithCustomError(contract, "NotVerified");
    });

    it("Should not allow past event dates", async function () {
      const pastDate = Math.floor(Date.now() / 1000) - 86400; // 1 day ago
      
      await expect(
        contract.connect(organizer).createEvent(
          TICKET_PRICE,
          TOTAL_TICKETS,
          pastDate,
          MAX_RESALE_PRICE
        )
      ).to.be.revertedWithCustomError(contract, "InvalidDate");
    });
  });

  describe("Ticket Purchasing", function () {
    beforeEach(async function () {
      await contract.connect(organizer).createEvent(
        TICKET_PRICE,
        TOTAL_TICKETS,
        EVENT_DATE,
        MAX_RESALE_PRICE
      );
    });

    it("Should buy single ticket", async function () {
      const tx = await contract.connect(buyer1).buyTickets(0, 1, {
        value: TICKET_PRICE
      });

      await expect(tx)
        .to.emit(contract, "TicketMinted")
        .withArgs(0, 0, buyer1.address);

      expect(await contract.ownerOf(0)).to.equal(buyer1.address);
      expect(await contract.getUserTicketCount(buyer1.address, 0)).to.equal(1);
    });

    it("Should buy multiple tickets", async function () {
      const quantity = 3;
      const totalPrice = TICKET_PRICE * BigInt(quantity);
      
      const tx = await contract.connect(buyer1).buyTickets(0, quantity, {
        value: totalPrice
      });

      await expect(tx)
        .to.emit(contract, "TicketsBought")
        .withArgs(0, buyer1.address, quantity, [0, 1, 2]);

      expect(await contract.getUserTicketCount(buyer1.address, 0)).to.equal(quantity);
    });

    it("Should not allow buying more than 5 tickets", async function () {
      await expect(
        contract.connect(buyer1).buyTickets(0, 6, {
          value: TICKET_PRICE * 6n
        })
      ).to.be.revertedWithCustomError(contract, "InvalidQuantity");
    });

    it("Should handle platform fees correctly", async function () {
      const initialOrganizerBalance = await contract.pendingWithdrawals(organizer.address);
      const initialPlatformBalance = await contract.pendingWithdrawals(owner.address);

      await contract.connect(buyer1).buyTickets(0, 1, {
        value: TICKET_PRICE
      });

      const expectedPlatformFee = (TICKET_PRICE * 500n) / 10000n; // 5%
      const expectedOrganizerAmount = TICKET_PRICE - expectedPlatformFee;

      expect(await contract.pendingWithdrawals(organizer.address))
        .to.equal(initialOrganizerBalance + expectedOrganizerAmount);
      expect(await contract.pendingWithdrawals(owner.address))
        .to.equal(initialPlatformBalance + expectedPlatformFee);
    });
  });

  describe("Resale Marketplace", function () {
    beforeEach(async function () {
      await contract.connect(organizer).createEvent(
        TICKET_PRICE,
        TOTAL_TICKETS,
        EVENT_DATE,
        MAX_RESALE_PRICE
      );
      
      await contract.connect(buyer1).buyTickets(0, 1, {
        value: TICKET_PRICE
      });
    });

    it("Should list ticket for resale", async function () {
      const tx = await contract.connect(buyer1).listTicket(0);

      await expect(tx)
        .to.emit(contract, "TicketListed")
        .withArgs(0, buyer1.address, MAX_RESALE_PRICE);

      const listing = await contract.getResaleListing(0);
      expect(listing.seller).to.equal(buyer1.address);
      expect(listing.price).to.equal(MAX_RESALE_PRICE);
      expect(listing.isActive).to.be.true;
    });

    it("Should buy resale ticket", async function () {
      await contract.connect(buyer1).listTicket(0);

      const tx = await contract.connect(buyer2).buyResaleTicket(0, {
        value: MAX_RESALE_PRICE
      });

      await expect(tx)
        .to.emit(contract, "TicketResold")
        .withArgs(0, buyer1.address, buyer2.address, MAX_RESALE_PRICE);

      expect(await contract.ownerOf(0)).to.equal(buyer2.address);
    });

    it("Should handle resale royalties correctly", async function () {
      await contract.connect(buyer1).listTicket(0);

      const initialSellerBalance = await contract.pendingWithdrawals(buyer1.address);
      const initialOrganizerBalance = await contract.pendingWithdrawals(organizer.address);

      await contract.connect(buyer2).buyResaleTicket(0, {
        value: MAX_RESALE_PRICE
      });

      const expectedRoyalty = (MAX_RESALE_PRICE * 500n) / 10000n; // 5%
      const expectedSellerAmount = MAX_RESALE_PRICE - expectedRoyalty;

      expect(await contract.pendingWithdrawals(buyer1.address))
        .to.equal(initialSellerBalance + expectedSellerAmount);
      expect(await contract.pendingWithdrawals(organizer.address))
        .to.equal(initialOrganizerBalance + expectedRoyalty);
    });
  });

  describe("Withdrawals", function () {
    beforeEach(async function () {
      await contract.connect(organizer).createEvent(
        TICKET_PRICE,
        TOTAL_TICKETS,
        EVENT_DATE,
        MAX_RESALE_PRICE
      );
      
      await contract.connect(buyer1).buyTickets(0, 1, {
        value: TICKET_PRICE
      });
    });

    it("Should allow withdrawal of funds", async function () {
      const pendingAmount = await contract.pendingWithdrawals(organizer.address);
      expect(pendingAmount).to.be.gt(0);

      const initialBalance = await ethers.provider.getBalance(organizer.address);
      
      const tx = await contract.connect(organizer).withdraw();
      const receipt = await tx.wait();
      const gasUsed = receipt.gasUsed * receipt.gasPrice;

      const finalBalance = await ethers.provider.getBalance(organizer.address);
      
      expect(finalBalance).to.equal(initialBalance + pendingAmount - gasUsed);
      expect(await contract.pendingWithdrawals(organizer.address)).to.equal(0);
    });
  });

  describe("Event Cancellation and Refunds", function () {
    beforeEach(async function () {
      await contract.connect(organizer).createEvent(
        TICKET_PRICE,
        TOTAL_TICKETS,
        EVENT_DATE,
        MAX_RESALE_PRICE
      );
      
      await contract.connect(buyer1).buyTickets(0, 1, {
        value: TICKET_PRICE
      });
    });

    it("Should allow organizer to cancel event", async function () {
      const tx = await contract.connect(organizer).cancelEvent(0);

      await expect(tx)
        .to.emit(contract, "EventCancelled")
        .withArgs(0, organizer.address);

      const event = await contract.getEvent(0);
      expect(event.isCancelled).to.be.true;
      expect(event.isActive).to.be.false;
    });

    it("Should allow refund claims for cancelled events", async function () {
      await contract.connect(organizer).cancelEvent(0);

      const tx = await contract.connect(buyer1).claimRefund(0);

      await expect(tx)
        .to.emit(contract, "RefundClaimed")
        .withArgs(0, buyer1.address, TICKET_PRICE);

      expect(await contract.pendingWithdrawals(buyer1.address)).to.equal(TICKET_PRICE);
    });
  });

  describe("Ticket Usage", function () {
    beforeEach(async function () {
      await contract.connect(organizer).createEvent(
        TICKET_PRICE,
        TOTAL_TICKETS,
        Math.floor(Date.now() / 1000) + 100, // Event starts in 100 seconds
        MAX_RESALE_PRICE
      );
      
      await contract.connect(buyer1).buyTickets(0, 1, {
        value: TICKET_PRICE
      });

      // Fast forward time to after event start
      await ethers.provider.send("evm_increaseTime", [200]);
      await ethers.provider.send("evm_mine");
    });

    it("Should allow organizer to use ticket", async function () {
      const tx = await contract.connect(organizer).useTicket(0);

      await expect(tx)
        .to.emit(contract, "TicketUsed")
        .withArgs(0, 0);

      const ticket = await contract.getTicket(0);
      expect(ticket.isUsed).to.be.true;
    });

    it("Should not allow non-organizer to use ticket", async function () {
      await expect(
        contract.connect(buyer1).useTicket(0)
      ).to.be.revertedWithCustomError(contract, "NotOrganizer");
    });
  });
});