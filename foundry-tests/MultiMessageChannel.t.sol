// SPDX-License-Identifier: GPL-3.0-or-later

pragma solidity ^0.8.17;

import "forge-std/Test.sol";
import "contracts/middle-layer/resource-mirror/MultiMessage.sol";

contract BatchChannelRegistry {
    mapping(address => mapping(uint8 => bool)) public registeredContractChannelMap;
    uint256 public sent;

    function setChannel(address target, uint8 id, bool enabled) external {
        registeredContractChannelMap[target][id] = enabled;
    }

    function sendSynPackage(uint8, bytes calldata, uint256, uint256) external {
        ++sent;
    }
}

contract BatchTarget {
    uint256 public prepared;

    function prepare(uint8 id) external returns (uint8, bytes memory, uint256, uint256, address) {
        ++prepared;
        return (id, bytes(""), 0, 0, msg.sender);
    }
}

contract MultiMessageChannelTest is Test, MultiMessage {
    BatchChannelRegistry private registry;
    BatchTarget private first;
    BatchTarget private second;

    function setUp() public {
        vm.etch(CROSS_CHAIN, address(new BatchChannelRegistry()).code);
        registry = BatchChannelRegistry(CROSS_CHAIN);
        first = new BatchTarget();
        second = new BatchTarget();
        whitelistTargets[address(first)] = true;
        whitelistTargets[address(second)] = true;
        registry.setChannel(address(first), GROUP_CHANNEL_ID, true);
        registry.setChannel(address(second), BUCKET_CHANNEL_ID, true);
    }

    function _sendBatch(uint8 secondChannel) private {
        address[] memory targets = new address[](2);
        targets[0] = address(first);
        targets[1] = address(second);
        bytes[] memory data = new bytes[](2);
        data[0] = abi.encodeCall(BatchTarget.prepare, (GROUP_CHANNEL_ID));
        data[1] = abi.encodeCall(BatchTarget.prepare, (secondChannel));
        this.sendMessages(targets, data, new uint256[](2));
    }

    function testRegisteredChannels() public {
        _sendBatch(BUCKET_CHANNEL_ID);
        assertEq(registry.sent(), 1);
        assertEq(first.prepared(), 1);
        assertEq(second.prepared(), 1);
    }

    function testDisabledChannelRollsBackEntireBatch() public {
        registry.setChannel(address(second), BUCKET_CHANNEL_ID, false);
        vm.expectRevert("channel not registered");
        _sendBatch(BUCKET_CHANNEL_ID);
        assertEq(first.prepared(), 0);
        assertEq(second.prepared(), 0);
        assertEq(registry.sent(), 0);
    }

    function testRegistrationIsSpecificToTarget() public {
        vm.expectRevert("channel not registered");
        _sendBatch(GROUP_CHANNEL_ID);
        assertEq(registry.sent(), 0);
    }
}
