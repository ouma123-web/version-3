#pragma once

#include <string>
#include <optional>
#include <vector>
#include "models/ProviderMachine.h"

class MachineService {
public:
    // Machine registration
    static bool registerMachine(ProviderMachine& machine);
    
    // Machine retrieval
    static std::optional<ProviderMachine> getMachineById(const std::string& id);
    static std::vector<ProviderMachine> getMachinesByProviderId(const std::string& provider_id);
    static std::vector<ProviderMachine> getAvailableMachines();
    
    // Machine management
    static bool updateMachine(const ProviderMachine& machine);
    static bool unregisterMachine(const std::string& id);
    
    
    // Marketplace machine structure with provider info
    struct MarketplaceMachine {
        ProviderMachine machine;
        std::string provider_username;
    };
    
    // Marketplace methods
    static std::vector<MarketplaceMachine> getAvailableMachinesForMarketplace();

private:
    // Private constructor (static class)
    MachineService() = default;
};
