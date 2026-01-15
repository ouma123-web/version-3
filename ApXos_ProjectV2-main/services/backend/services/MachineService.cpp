#include "MachineService.h"
#include "database/DatabaseManager.h"
#include <iostream>

bool MachineService::registerMachine(ProviderMachine& machine) {
    try {
        // Validate machine data
        if (!machine.isValid()) {
            return false;
        }
        
        return machine.save();
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to register machine: " << e.what() << std::endl;
        return false;
    }
}

std::optional<ProviderMachine> MachineService::getMachineById(const std::string& id) {
    try {
        return ProviderMachine::findById(id);
    } catch (const std::exception& e) {
        std::cerr << "Failed to get machine by ID: " << e.what() << std::endl;
        return std::nullopt;
    }
}

std::vector<ProviderMachine> MachineService::getMachinesByProviderId(const std::string& provider_id) {
    try {
        return ProviderMachine::findByProviderId(provider_id);
    } catch (const std::exception& e) {
        std::cerr << "Failed to get machines by provider ID: " << e.what() << std::endl;
        return {};
    }
}

std::vector<ProviderMachine> MachineService::getAvailableMachines() {
    try {
        return ProviderMachine::findAvailableMachines();
    } catch (const std::exception& e) {
        std::cerr << "Failed to get available machines: " << e.what() << std::endl;
        return {};
    }
}

bool MachineService::updateMachine(const ProviderMachine& machine) {
    try {
        // Convert ProviderMachine to MachineData
        DatabaseManager::MachineData machineData = machine.toMachineData();
        return DatabaseManager::getInstance().updateMachine(machineData);
    } catch (const std::exception& e) {
        std::cerr << "Failed to update machine: " << e.what() << std::endl;
        return false;
    }
}

bool MachineService::unregisterMachine(const std::string& id) {
    try {
        return DatabaseManager::getInstance().unregisterMachine(id);
    } catch (const std::exception& e) {
        std::cerr << "Failed to unregister machine: " << e.what() << std::endl;
        return false;
    }
}

std::vector<MachineService::MarketplaceMachine> MachineService::getAvailableMachinesForMarketplace() {
    std::vector<MarketplaceMachine> marketplaceMachines;
    
    try {
        // Get all available machines
        auto machines = getAvailableMachines();
        
        for (const auto& machine : machines) {
            // Get provider username
            auto provider = DatabaseManager::getInstance().findUserById(machine.getProviderId());
            std::string providerUsername = provider.has_value() ? provider.value().username : "Unknown";
            
            MarketplaceMachine marketplaceMachine;
            marketplaceMachine.machine = machine;
            marketplaceMachine.provider_username = providerUsername;
            
            marketplaceMachines.push_back(marketplaceMachine);
        }
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to get available machines for marketplace: " << e.what() << std::endl;
    }
    
    return marketplaceMachines;
}