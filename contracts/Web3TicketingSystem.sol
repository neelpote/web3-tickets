// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

/**
 * @title Web3TicketingSystem
 * @dev NFT-based event ticketing system with resale marketplace
 * @author Web3 Tickets Team
 */
contract Web3TicketingSystem is ERC721, Ownable, ReentrancyGuard, Pausable {
    uint256 private _tokenIdCounter;
    uint256 private _eventIdCounter;

    // Platform fee (5% = 500 basis points)
    uint256 public constant PLATFORM_FEE_BPS = 500;
    uint256 public constant MAX_BPS = 10000;
    
    // Limits
    uint8 public constant MAX_TICKETS_PER_USER = 5;
    uint8 public constant MAX_RESALES_PER_TICKET = 5;

    // Custom errors for gas optimization
    error NotVerified();
    error AlreadyVerified();
    error InvalidDate();
    error InvalidPrice();
    error InvalidQuantity();
    error NotOrganizer();
    error NotActive();
    error InsufficientPayment();
    error EventDatePassed();
    error SoldOut();
    error MaxTicketsReached();
    error NotOwner();
    error EventNotCancelled();
    error TicketAlreadyUsed();
    error MaxResalesReached();
    error AlreadyListed();
    error NotListed();
    error CannotBuyOwnTicket();
    error NoFunds();
    error TransferFailed();
    error EventNotStarted();
    error TicketNotExists();
    error EventNotExists();
    error ContractPaused();

    // Optimized structs for storage efficiency
    struct Ticket {
        address originalBuyer;      // 20 bytes - slot 1
        uint96 originalPrice;       // 12 bytes (enough for 79B ETH)
        uint256 eventId;            // 32 bytes - slot 2
        uint64 purchaseTimestamp;   // 8 bytes - slot 3
        uint8 resaleCount;          // 1 byte
        bool isUsed;                // 1 byte
        // 22 bytes remaining in slot 3
    }

    struct Event {
        address organizer;          // 20 bytes - slot 1
        uint32 totalTickets;        // 4 bytes
        uint32 ticketsSold;         // 4 bytes
        bool isActive;              // 1 byte
        bool isCancelled;           // 1 byte
        // 2 bytes remaining in slot 1
        uint96 ticketPrice;         // 12 bytes - slot 2
        uint96 maxResalePrice;      // 12 bytes
        uint64 eventDate;           // 8 bytes - slot 3
        // 24 bytes remaining in slot 3
    }

    struct ResaleListing {
        address seller;             // 20 bytes - slot 1
        uint96 price;               // 12 bytes
        bool isActive;              // 1 byte
        // 31 bytes remaining in slot 1
    }

    // State mappings
    mapping(uint256 => Ticket) public tickets;
    mapping(uint256 => Event) public events;
    mapping(uint256 => ResaleListing) public resaleListings;
    mapping(address => bool) public verifiedUsers;
    mapping(address => mapping(uint256 => uint8)) private userTickets;
    mapping(address => uint256) public pendingWithdrawals;

    // Events
    event EventCreated(uint256 indexed eventId, address indexed organizer, uint96 ticketPrice);
    event TicketMinted(uint256 indexed tokenId, uint256 indexed eventId, address indexed buyer);
    event TicketsBought(uint256 indexed eventId, address indexed buyer, uint8 quantity, uint256[] tokenIds);
    event TicketListed(uint256 indexed tokenId, address indexed seller, uint96 price);
    event TicketResold(uint256 indexed tokenId, address indexed seller, address indexed buyer, uint96 price);
    event UserVerified(address indexed user);
    event EventCancelled(uint256 indexed eventId, address indexed organizer);
    event TicketUsed(uint256 indexed tokenId, uint256 indexed eventId);
    event FundsWithdrawn(address indexed user, uint256 amount);
    event RefundClaimed(uint256 indexed tokenId, address indexed user, uint96 amount);

    constructor() ERC721("Web3Ticket", "W3TKT") Ownable(msg.sender) {}

    // Modifiers
    modifier onlyVerified() {
        if (!verifiedUsers[msg.sender]) revert NotVerified();
        _;
    }



    modifier eventExists(uint256 eventId) {
        if (eventId >= _eventIdCounter) revert EventNotExists();
        _;
    }

    modifier ticketExists(uint256 tokenId) {
        if (_ownerOf(tokenId) == address(0)) revert TicketNotExists();
        _;
    }

    /**
     * @dev Verify a user (only owner can call)
     * @param user Address to verify
     */
    function verifyUser(address user) external onlyOwner {
        if (verifiedUsers[user]) revert AlreadyVerified();
        verifiedUsers[user] = true;
        emit UserVerified(user);
    }

    /**
     * @dev Batch verify multiple users
     * @param users Array of addresses to verify
     */
    function batchVerifyUsers(address[] calldata users) external onlyOwner {
        for (uint256 i = 0; i < users.length; i++) {
            if (!verifiedUsers[users[i]]) {
                verifiedUsers[users[i]] = true;
                emit UserVerified(users[i]);
            }
        }
    }

    /**
     * @dev Create a new event
     * @param ticketPrice Price per ticket in wei
     * @param totalTickets Total number of tickets available
     * @param eventDate Unix timestamp of event date
     * @param maxResalePrice Maximum resale price in wei
     * @return eventId The ID of the created event
     */
    function createEvent(
        uint96 ticketPrice,
        uint32 totalTickets,
        uint64 eventDate,
        uint96 maxResalePrice
    ) external whenNotPaused returns (uint256) {
        if (eventDate <= block.timestamp) revert InvalidDate();
        if (ticketPrice == 0) revert InvalidPrice();
        if (maxResalePrice < ticketPrice) revert InvalidPrice();
        if (totalTickets == 0) revert InvalidQuantity();

        uint256 eventId = _eventIdCounter++;
        Event storage e = events[eventId];
        e.organizer = msg.sender;
        e.ticketPrice = ticketPrice;
        e.totalTickets = totalTickets;
        e.eventDate = eventDate;
        e.isActive = true;
        e.maxResalePrice = maxResalePrice;

        emit EventCreated(eventId, msg.sender, ticketPrice);
        return eventId;
    }

    /**
     * @dev Cancel an event (only organizer)
     * @param eventId ID of the event to cancel
     */
    function cancelEvent(uint256 eventId) external eventExists(eventId) whenNotPaused {
        Event storage e = events[eventId];
        if (msg.sender != e.organizer) revert NotOrganizer();
        if (!e.isActive || e.isCancelled) revert NotActive();

        e.isActive = false;
        e.isCancelled = true;

        emit EventCancelled(eventId, msg.sender);
    }

    /**
     * @dev Buy multiple tickets at once (1-5 tickets per transaction)
     * @param eventId ID of the event
     * @param quantity Number of tickets to buy (1-5)
     * @return tokenIds Array of minted token IDs
     */
    function buyTickets(uint256 eventId, uint8 quantity) 
        external 
        payable 
        eventExists(eventId) 
        whenNotPaused 
        nonReentrant 
        returns (uint256[] memory) 
    {
        if (quantity == 0 || quantity > MAX_TICKETS_PER_USER) revert InvalidQuantity();
        
        Event storage e = events[eventId];
        if (!e.isActive || e.isCancelled) revert NotActive();
        if (block.timestamp >= e.eventDate) revert EventDatePassed();
        if (userTickets[msg.sender][eventId] + quantity > MAX_TICKETS_PER_USER) revert MaxTicketsReached();
        if (e.ticketsSold + quantity > e.totalTickets) revert SoldOut();

        uint256 totalPrice = uint256(e.ticketPrice) * quantity;
        if (msg.value < totalPrice) revert InsufficientPayment();

        uint256[] memory tokenIds = new uint256[](quantity);

        // Mint tickets
        for (uint8 i = 0; i < quantity; i++) {
            uint256 tokenId = _tokenIdCounter++;
            Ticket storage t = tickets[tokenId];
            t.eventId = eventId;
            t.originalBuyer = msg.sender;
            t.originalPrice = e.ticketPrice;
            t.purchaseTimestamp = uint64(block.timestamp);

            _safeMint(msg.sender, tokenId);
            tokenIds[i] = tokenId;

            emit TicketMinted(tokenId, eventId, msg.sender);
        }

        // Update counters
        unchecked {
            userTickets[msg.sender][eventId] += quantity;
            e.ticketsSold += quantity;
        }

        // Handle payments
        uint256 platformFee = (totalPrice * PLATFORM_FEE_BPS) / MAX_BPS;
        unchecked {
            pendingWithdrawals[owner()] += platformFee;
            pendingWithdrawals[e.organizer] += totalPrice - platformFee;
            
            // Refund excess payment
            if (msg.value > totalPrice) {
                pendingWithdrawals[msg.sender] += msg.value - totalPrice;
            }
        }

        emit TicketsBought(eventId, msg.sender, quantity, tokenIds);
        return tokenIds;
    }

    /**
     * @dev Claim refund for cancelled event
     * @param tokenId ID of the ticket
     */
    function claimRefund(uint256 tokenId) external ticketExists(tokenId) whenNotPaused nonReentrant {
        if (ownerOf(tokenId) != msg.sender) revert NotOwner();
        
        Ticket storage t = tickets[tokenId];
        Event storage e = events[t.eventId];
        
        if (!e.isCancelled) revert EventNotCancelled();
        if (t.isUsed) revert TicketAlreadyUsed();

        t.isUsed = true;
        unchecked {
            pendingWithdrawals[msg.sender] += t.originalPrice;
        }

        emit RefundClaimed(tokenId, msg.sender, t.originalPrice);
    }

    /**
     * @dev List ticket for resale at max resale price
     * @param tokenId ID of the ticket to list
     */
    function listTicket(uint256 tokenId) external ticketExists(tokenId) whenNotPaused {
        if (ownerOf(tokenId) != msg.sender) revert NotOwner();
        
        Ticket storage t = tickets[tokenId];
        Event storage e = events[t.eventId];
        
        if (t.isUsed) revert TicketAlreadyUsed();
        if (!e.isActive || e.isCancelled) revert NotActive();
        if (t.resaleCount >= MAX_RESALES_PER_TICKET) revert MaxResalesReached();
        if (resaleListings[tokenId].isActive) revert AlreadyListed();

        // Use event's max resale price
        resaleListings[tokenId] = ResaleListing({
            seller: msg.sender,
            price: e.maxResalePrice,
            isActive: true
        });

        emit TicketListed(tokenId, msg.sender, e.maxResalePrice);
    }

    /**
     * @dev Cancel resale listing
     * @param tokenId ID of the ticket
     */
    function cancelListing(uint256 tokenId) external ticketExists(tokenId) whenNotPaused {
        if (ownerOf(tokenId) != msg.sender) revert NotOwner();
        if (!resaleListings[tokenId].isActive) revert NotListed();

        resaleListings[tokenId].isActive = false;
    }

    /**
     * @dev Buy a resale ticket
     * @param tokenId ID of the ticket to buy
     */
    function buyResaleTicket(uint256 tokenId) 
        external 
        payable 
        ticketExists(tokenId) 
        whenNotPaused 
        nonReentrant 
    {
        ResaleListing storage listing = resaleListings[tokenId];
        if (!listing.isActive) revert NotListed();
        
        Ticket storage t = tickets[tokenId];
        Event storage e = events[t.eventId];
        
        if (msg.value < listing.price) revert InsufficientPayment();
        if (t.isUsed) revert TicketAlreadyUsed();
        if (!e.isActive || e.isCancelled) revert NotActive();
        if (block.timestamp >= e.eventDate) revert EventDatePassed();
        if (msg.sender == listing.seller) revert CannotBuyOwnTicket();
        if (userTickets[msg.sender][t.eventId] >= MAX_TICKETS_PER_USER) revert MaxTicketsReached();

        address seller = listing.seller;
        uint256 salePrice = listing.price;

        // Update ticket and user counts
        unchecked {
            ++t.resaleCount;
            ++userTickets[msg.sender][t.eventId];
            --userTickets[seller][t.eventId];
        }

        listing.isActive = false;
        _transfer(seller, msg.sender, tokenId);

        // Handle payments - 5% royalty to organizer, 95% to seller
        uint256 royalty = (salePrice * PLATFORM_FEE_BPS) / MAX_BPS;
        unchecked {
            pendingWithdrawals[seller] += salePrice - royalty;
            pendingWithdrawals[e.organizer] += royalty;
            
            // Refund excess payment
            if (msg.value > salePrice) {
                pendingWithdrawals[msg.sender] += msg.value - salePrice;
            }
        }

        emit TicketResold(tokenId, seller, msg.sender, uint96(salePrice));
    }

    /**
     * @dev Withdraw pending funds
     */
    function withdraw() external whenNotPaused nonReentrant {
        uint256 amount = pendingWithdrawals[msg.sender];
        if (amount == 0) revert NoFunds();

        pendingWithdrawals[msg.sender] = 0;
        
        (bool success, ) = payable(msg.sender).call{value: amount}("");
        if (!success) revert TransferFailed();

        emit FundsWithdrawn(msg.sender, amount);
    }

    /**
     * @dev Use ticket (only organizer can mark as used)
     * @param tokenId ID of the ticket to use
     */
    function useTicket(uint256 tokenId) external ticketExists(tokenId) whenNotPaused {
        Ticket storage t = tickets[tokenId];
        Event storage e = events[t.eventId];
        
        if (msg.sender != e.organizer) revert NotOrganizer();
        if (t.isUsed) revert TicketAlreadyUsed();
        if (e.isCancelled) revert NotActive();
        if (block.timestamp < e.eventDate) revert EventNotStarted();

        t.isUsed = true;
        emit TicketUsed(tokenId, t.eventId);
    }

    // View functions
    function getTicket(uint256 tokenId) external view ticketExists(tokenId) returns (Ticket memory) {
        return tickets[tokenId];
    }

    function getEvent(uint256 eventId) external view eventExists(eventId) returns (Event memory) {
        return events[eventId];
    }

    function getUserTicketCount(address user, uint256 eventId) external view returns (uint8) {
        return userTickets[user][eventId];
    }

    function getTotalEvents() external view returns (uint256) {
        return _eventIdCounter;
    }

    function getTotalTickets() external view returns (uint256) {
        return _tokenIdCounter;
    }

    function getResaleListing(uint256 tokenId) external view returns (ResaleListing memory) {
        return resaleListings[tokenId];
    }

    /**
     * @dev Get multiple events at once
     * @param startId Starting event ID
     * @param count Number of events to fetch
     * @return events Array of events
     */
    function getEvents(uint256 startId, uint256 count) external view returns (Event[] memory) {
        if (startId >= _eventIdCounter) return new Event[](0);
        
        uint256 endId = startId + count;
        if (endId > _eventIdCounter) {
            endId = _eventIdCounter;
        }
        
        Event[] memory result = new Event[](endId - startId);
        for (uint256 i = startId; i < endId; i++) {
            result[i - startId] = events[i];
        }
        
        return result;
    }

    /**
     * @dev Get user's tickets for a specific event
     * @param user User address
     * @param eventId Event ID
     * @return tokenIds Array of token IDs owned by user for the event
     */
    function getUserTicketsForEvent(address user, uint256 eventId) external view returns (uint256[] memory) {
        uint256 userTicketCount = userTickets[user][eventId];
        if (userTicketCount == 0) return new uint256[](0);
        
        uint256[] memory result = new uint256[](userTicketCount);
        uint256 found = 0;
        
        for (uint256 i = 0; i < _tokenIdCounter && found < userTicketCount; i++) {
            if (_ownerOf(i) == user && tickets[i].eventId == eventId) {
                result[found] = i;
                found++;
            }
        }
        
        return result;
    }

    // Admin functions
    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    /**
     * @dev Emergency withdraw (only owner, only when paused)
     */
    function emergencyWithdraw() external onlyOwner {
        require(paused(), "Contract must be paused");
        uint256 balance = address(this).balance;
        (bool success, ) = payable(owner()).call{value: balance}("");
        if (!success) revert TransferFailed();
    }

    // Override required by Solidity
    function supportsInterface(bytes4 interfaceId) public view virtual override(ERC721) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}